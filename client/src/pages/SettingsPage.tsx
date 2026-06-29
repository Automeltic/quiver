import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { useState } from 'react';
import toast from 'react-hot-toast';

export default function SettingsPage() {
  const { user } = useAuth();
  const { theme, setTheme, customColors, setCustomColors } = useTheme();
  const [colorKey, setColorKey] = useState('');
  const [colorValue, setColorValue] = useState('');

  const addCustomColor = () => {
    if (!colorKey.trim() || !colorValue.trim()) return;
    setCustomColors({ ...customColors, [colorKey.trim()]: colorValue.trim() });
    setColorKey('');
    setColorValue('');
    toast.success('Custom color added');
  };

  const removeColor = (key: string) => {
    const { [key]: _, ...rest } = customColors;
    setCustomColors(rest);
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Settings</h1>

      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-3">Profile</h2>
        <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
          {user ? (
            <div className="space-y-2 text-sm">
              <p><span className="text-gray-500">Email:</span> {user.email}</p>
              <p><span className="text-gray-500">Display Name:</span> {user.displayName}</p>
              <p><span className="text-gray-500">Provider:</span> {user.authProvider}</p>
            </div>
          ) : (
            <p className="text-gray-400 text-sm">Not logged in</p>
          )}
        </div>
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-3">Theme</h2>
        <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
          <div className="flex gap-3 mb-4">
            {(['light', 'dark', 'custom'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTheme(t)}
                className={`px-4 py-2 text-sm rounded-md border ${
                  theme === t
                    ? 'bg-quiver-600 text-white border-quiver-600'
                    : 'border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>

          {theme === 'custom' && (
            <div>
              <h3 className="text-sm font-medium mb-2">Custom Colors</h3>
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={colorKey}
                  onChange={(e) => setColorKey(e.target.value)}
                  placeholder="CSS variable name (e.g. bg)"
                  className="flex-1 text-sm border border-gray-200 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-800"
                />
                <input
                  type="color"
                  value={colorValue}
                  onChange={(e) => setColorValue(e.target.value)}
                  className="w-10 h-8 rounded cursor-pointer"
                />
                <button
                  onClick={addCustomColor}
                  className="px-3 py-1 text-sm bg-quiver-600 text-white rounded hover:bg-quiver-700"
                >
                  Add
                </button>
              </div>
              <div className="space-y-1">
                {Object.entries(customColors).map(([key, value]) => (
                  <div key={key} className="flex items-center justify-between text-sm py-1 px-2 rounded bg-gray-50 dark:bg-gray-800">
                    <span>--color-{key}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-gray-500">{value}</span>
                      <div className="w-4 h-4 rounded border" style={{ backgroundColor: value }} />
                      <button onClick={() => removeColor(key)} className="text-red-500 hover:text-red-700 text-xs">x</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
