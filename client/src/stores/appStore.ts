import { create } from 'zustand';
import { io, Socket } from 'socket.io-client';
import { Snippet } from '../services/api';

interface AppState {
  sidebarOpen: boolean;
  activeSnippetId: string | null;
  activeSnippet: Snippet | null;
  socket: Socket | null;
  connectedUsers: string[];
  searchQuery: string;
  toggleSidebar: () => void;
  setActiveSnippet: (snippet: Snippet | null) => void;
  setActiveSnippetId: (id: string | null) => void;
  connectSocket: (token: string) => void;
  disconnectSocket: () => void;
  setConnectedUsers: (users: string[]) => void;
  setSearchQuery: (query: string) => void;
}

export const useStore = create<AppState>((set, get) => ({
  sidebarOpen: true,
  activeSnippetId: null,
  activeSnippet: null,
  socket: null,
  connectedUsers: [],
  searchQuery: '',

  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),

  setActiveSnippet: (snippet) => set({ activeSnippet: snippet, activeSnippetId: snippet?.id || null }),

  setActiveSnippetId: (id) => set({ activeSnippetId: id }),

  connectSocket: (token: string) => {
    const existing = get().socket;
    if (existing?.connected) return;

    const socket = io('/', {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      console.log('Socket connected');
    });

    socket.on('presence-update', (data: { users: string[] }) => {
      set({ connectedUsers: data.users });
    });

    socket.on('disconnect', () => {
      console.log('Socket disconnected');
      set({ connectedUsers: [] });
    });

    set({ socket });
  },

  disconnectSocket: () => {
    const socket = get().socket;
    if (socket) {
      socket.disconnect();
      set({ socket: null, connectedUsers: [] });
    }
  },

  setConnectedUsers: (users) => set({ connectedUsers: users }),

  setSearchQuery: (query) => set({ searchQuery: query }),
}));
