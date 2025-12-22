# Chat Note Taker

A categorized note-taking app with a chat-like interface. Built as a Progressive Web App (PWA) that can be installed on any device.

## Features

- 📝 Five category types: Captured, Blocked, Idea, Daily, State
- 💬 Chat-like interface for natural note-taking
- 🗂️ Thread-based organization
- 💾 Offline support with IndexedDB
- 📱 Installable as a Progressive Web App
- 🎨 Dark mode interface
- ⌨️ Keyboard shortcuts (Shift+Enter to send)

## Installation

### Local Development

1. Serve the files using any HTTP server. For example:

```bash
# Using Python 3
python3 -m http.server 8000

# Using Node.js http-server
npx http-server -p 8000

# Using PHP
php -S localhost:8000
```

2. Open your browser to `http://localhost:8000`

3. To install as a PWA, click the install button in your browser's address bar

### PWA Icons

Before deploying, you'll need to create app icons:

- Create `icon-192.png` (192x192 pixels)
- Create `icon-512.png` (512x512 pixels)

**Quick Setup Options:**

1. **Use the built-in generator**: Open `docs/generate-icons.html` in your browser and click download
2. **Material Icons**: Visit [Google Fonts Icons](https://fonts.google.com/icons) and download a chat/note icon
3. **Flaticon**: Browse [Flaticon](https://www.flaticon.com/) for free icons
4. **IconKitchen**: Use [Icon Kitchen](https://icon.kitchen/) to generate PWA icons instantly

Place the generated icons in `src/assets/icons/`. See `docs/ICON_SETUP.md` for detailed instructions.

## Project Structure

```
chat_note_taker/
├── index.html                      # Main HTML entry point
├── manifest.json                   # PWA manifest
├── service-worker.js               # Offline support
├── README.md                       # This file
├── .gitignore                      # Git ignore rules
├── src/
│   └── assets/
│       ├── css/
│       │   └── styles.css          # All styles
│       ├── js/
│       │   └── app.js              # Application logic
│       └── icons/
│           ├── icon-192.png        # App icon (192x192)
│           └── icon-512.png        # App icon (512x512)
└── docs/
    ├── ICON_SETUP.md               # Icon creation guide
    └── generate-icons.html         # Icon generator tool
```

## Usage

### Creating a Note

1. Click a category pill (Captured, Blocked, Idea, Daily, or State)
2. A starter message appears based on the category
3. Type your note in the input field
4. Press Shift+Enter or click the send button
5. Your note is saved to a thread in the sidebar

### Managing Threads

- **Switch threads**: Click any thread in the sidebar
- **Edit title**: Hover over a thread and click the edit icon
- **Delete thread**: Hover over a thread and click the delete icon
- **New chat**: Click the "New Chat" button to start fresh

### Keyboard Shortcuts

- `Shift+Enter` - Send message
- `Enter` - New line in message

## Data Storage

All data is stored locally in your browser using IndexedDB:

- **Threads**: Thread metadata and categories
- **Messages**: All note messages
- **App State**: Last active thread

Data persists across sessions and is never sent to any server.

## Browser Support

Works in all modern browsers that support:
- IndexedDB
- Service Workers
- ES6+ JavaScript

Recommended browsers:
- Chrome/Edge (v80+)
- Firefox (v75+)
- Safari (v13+)
- Mobile browsers (iOS Safari, Chrome Mobile)

## Deployment

To deploy to a hosting service:

1. Add your app icons to `src/assets/icons/` (`icon-192.png` and `icon-512.png`)
2. Upload all files to your web host
3. Ensure the server serves files over HTTPS (required for PWA)

### GitHub Pages

The app uses relative paths and works on GitHub Pages out of the box:

1. Push your code to a GitHub repository
2. Go to Settings → Pages
3. Select your branch (usually `main`)
4. Click Save
5. Visit `https://username.github.io/repository-name/`

No configuration changes needed!

### Other Hosting Options

Works seamlessly on:
- Netlify (drag & drop or Git deploy)
- Vercel (automatic deployment)
- Cloudflare Pages (Git integration)
- Any static hosting service

## Development

The app is built with vanilla JavaScript, no build tools required.

**To modify:**

- **Styles**: Edit `src/assets/css/styles.css`
- **Logic**: Edit `src/assets/js/app.js`
- **Structure**: Edit `index.html`
- **PWA config**: Edit `manifest.json`

Changes are reflected immediately after refreshing the browser.

## License

MIT License - Feel free to use and modify as needed.

## Credits

Built with ❤️ as a simple, privacy-focused note-taking tool.

