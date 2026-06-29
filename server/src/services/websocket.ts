import { Server as SocketServer, Socket } from 'socket.io';
import { Server as HttpServer } from 'http';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { otEngine } from '../services/otEngine';
import { getSnippetById, getLock } from '../services/snippetService';
import { setPresence, removePresence, getPresence } from '../models/redis';
import { JwtPayload, OTOperation } from '../types';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  email?: string;
}

export function setupWebSocket(httpServer: HttpServer): SocketServer {
  const io = new SocketServer(httpServer, {
    cors: {
      origin: config.client.origin,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingInterval: 25000,
    pingTimeout: 20000,
  });

  io.use((socket: AuthenticatedSocket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) {
      return next(new Error('Authentication required'));
    }
    try {
      const decoded = jwt.verify(token as string, config.jwt.secret) as JwtPayload;
      socket.userId = decoded.userId;
      socket.email = decoded.email;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    console.log(`User ${socket.userId} connected`);

    socket.on('join-snippet', async (snippetId: string) => {
      try {
        const snippet = await getSnippetById(snippetId);
        if (!snippet) {
          socket.emit('error', { message: 'Snippet not found', code: 404 });
          return;
        }
        socket.join(`snippet:${snippetId}`);
        await setPresence(snippetId, socket.userId!);

        const doc = otEngine.getDocument(snippetId);
        if (!doc) {
          otEngine.setDocument(snippetId, snippet.content, 0);
        }

        const presence = await getPresence(snippetId);
        const lock = await getLock(snippetId);
        io.to(`snippet:${snippetId}`).emit('presence-update', { users: presence });
        if (lock) {
          socket.emit('lock-acquired', { userId: lock.userId, lockedAt: lock.lockedAt });
        }
      } catch (err: any) {
        socket.emit('error', { message: err.message, code: 500 });
      }
    });

    socket.on('leave-snippet', async (snippetId: string) => {
      socket.leave(`snippet:${snippetId}`);
      await removePresence(snippetId, socket.userId!);
      const presence = await getPresence(snippetId);
      io.to(`snippet:${snippetId}`).emit('presence-update', { users: presence });
    });

    socket.on('edit-op', async (payload: { snippetId: string; version: number; ops: OTOperation[] }) => {
      try {
        const lock = await getLock(payload.snippetId);
        if (lock && lock.userId !== socket.userId) {
          socket.emit('error', { message: 'Snippet is locked by another user', code: 423 });
          return;
        }

        const result = otEngine.applyOperation(payload.snippetId, payload.ops);
        if (!result) {
          socket.emit('error', { message: 'Document not initialized', code: 400 });
          return;
        }

        socket.emit('edit-ack', { version: result.version, ops: payload.ops });
        socket.to(`snippet:${payload.snippetId}`).emit('edit-transform', {
          version: result.version,
          ops: payload.ops,
          userId: socket.userId,
        });
      } catch (err: any) {
        socket.emit('error', { message: err.message, code: 500 });
      }
    });

    socket.on('lock-acquire', async (snippetId: string) => {
      try {
        const { lockSnippet } = await import('../services/snippetService');
        const success = await lockSnippet(snippetId, socket.userId!);
        if (success) {
          io.to(`snippet:${snippetId}`).emit('lock-acquired', { userId: socket.userId, lockedAt: new Date() });
        } else {
          socket.emit('error', { message: 'Could not acquire lock', code: 409 });
        }
      } catch (err: any) {
        socket.emit('error', { message: err.message, code: 500 });
      }
    });

    socket.on('lock-release', async (snippetId: string) => {
      try {
        const { unlockSnippet } = await import('../services/snippetService');
        const success = await unlockSnippet(snippetId, socket.userId!);
        if (success) {
          io.to(`snippet:${snippetId}`).emit('lock-released', { userId: socket.userId });
        }
      } catch (err: any) {
        socket.emit('error', { message: err.message, code: 500 });
      }
    });

    socket.on('disconnect', async () => {
      console.log(`User ${socket.userId} disconnected`);
      const rooms = Array.from(socket.rooms).filter(r => r.startsWith('snippet:'));
      for (const room of rooms) {
        const snippetId = room.replace('snippet:', '');
        await removePresence(snippetId, socket.userId!);
        const presence = await getPresence(snippetId);
        io.to(room).emit('presence-update', { users: presence });
      }
    });
  });

  return io;
}
