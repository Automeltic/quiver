import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import SnippetList from './pages/SnippetList';
import SnippetView from './pages/SnippetView';
import SnippetEditor from './pages/SnippetEditor';
import SearchPage from './pages/SearchPage';
import SettingsPage from './pages/SettingsPage';
import EmbedView from './pages/EmbedView';
import LoginPage from './pages/LoginPage';

export default function App() {
  return (
    <Routes>
      <Route path="/embed/:id" element={<EmbedView />} />
      <Route path="/login" element={<LoginPage />} />
      <Route element={<Layout />}>
        <Route path="/" element={<SnippetList />} />
        <Route path="/snippets/new" element={<SnippetEditor />} />
        <Route path="/snippets/:id" element={<SnippetView />} />
        <Route path="/snippets/:id/edit" element={<SnippetEditor />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
    </Routes>
  );
}
