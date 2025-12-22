# Icon Setup Guide

The app needs two PNG icons for full PWA functionality.

## Required Icons

Place these files in `src/assets/icons/`:

- `icon-192.png` - 192x192 pixels
- `icon-512.png` - 512x512 pixels

## Quick Setup Options

### Option 1: Material Icons (Recommended)

Material Icons provides high-quality icons that work great for PWAs.

1. Visit https://fonts.google.com/icons?icon.set=Material+Icons
2. Search for icons like: "chat", "note", "edit", "message", "notes"
3. Click on an icon you like (e.g., "chat_bubble" or "note")
4. Click "Download" in the top right
5. Download as PNG at 512px size
6. Use an image editor or online tool to:
   - Add a teal (#008080) background
   - Center the icon with proper padding
   - Export at 512x512 and 192x192

**Recommended icons:**
- `chat_bubble` - Classic chat bubble
- `note_alt` - Note with lines
- `edit_note` - Note with pencil
- `message` - Message icon
- `chat` - Chat bubbles

### Option 2: Flaticon

Flaticon offers thousands of free icons perfect for PWAs.

1. Visit https://www.flaticon.com/
2. Search: "chat note", "messaging", "notes", "notebook"
3. Choose a style (Filled, Outline, or Hand-drawn)
4. Download the icon (PNG format)
5. Select 512px size
6. Edit to add background color if needed
7. Resize to create both 192px and 512px versions

**Free categories to explore:**
- Chat & Messaging: https://www.flaticon.com/packs/chat-and-messaging
- Notes & Documents: https://www.flaticon.com/packs/note-taking

### Option 3: IconKitchen (Instant PWA Icons)

IconKitchen generates PWA icons automatically:

1. Visit https://icon.kitchen/
2. Upload any icon or choose from library
3. Select background color: #008080
4. Adjust padding and styling
5. Download the complete icon package
6. Extract `icon-192.png` and `icon-512.png` to your project

### Option 4: Favicon.io (Text-based Icons)

Create text-based icons quickly:

1. Visit https://favicon.io/favicon-generator/
2. Enter text: "CN" (Chat Notes)
3. Choose font and colors:
   - Background: #008080
   - Text: #FFFFFF
4. Download the package
5. Rename files to `icon-192.png` and `icon-512.png`

### Option 5: Create Simple Icons with HTML Canvas

You can generate simple placeholder icons using the provided script.

Run this in your browser console while on any page:

```javascript
function createIcon(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  
  // Background
  ctx.fillStyle = '#008080';
  ctx.fillRect(0, 0, size, size);
  
  // Chat bubble
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(size*0.2, size*0.25, size*0.6, size*0.4, size*0.05);
  ctx.fill();
  
  // Tail
  ctx.beginPath();
  ctx.moveTo(size*0.35, size*0.65);
  ctx.lineTo(size*0.25, size*0.75);
  ctx.lineTo(size*0.4, size*0.65);
  ctx.fill();
  
  // Lines
  ctx.strokeStyle = '#008080';
  ctx.lineWidth = size*0.02;
  ctx.lineCap = 'round';
  
  [0.35, 0.45, 0.55].forEach(y => {
    ctx.beginPath();
    ctx.moveTo(size*0.3, size*y);
    ctx.lineTo(size*0.7, size*y);
    ctx.stroke();
  });
  
  return canvas.toDataURL();
}

// Download icons
['192', '512'].forEach(size => {
  const link = document.createElement('a');
  link.download = `icon-${size}.png`;
  link.href = createIcon(parseInt(size));
  link.click();
});
```

## Design Guidelines

When choosing or creating icons:

- **Size**: Exactly 192x192 and 512x512 pixels
- **Background**: Solid color (teal #008080 recommended)
- **Foreground**: High contrast (white #FFFFFF works well)
- **Padding**: Leave 10-15% safe area around edges
- **Format**: PNG with transparency or solid background
- **Style**: Simple, recognizable at small sizes

## Recommended Color Scheme

To match the app's design:

- **Primary**: #008080 (Teal)
- **Secondary**: #00CED1 (Light Cyan)
- **Background**: #000000 (Black)
- **Text**: #FFFFFF (White)

## Testing Your Icons

After adding icons to the project:

1. Start the local server
2. Open DevTools (F12) → Application → Manifest
3. Verify both icons load without errors
4. Test installation on desktop and mobile
5. Check how icons look at different sizes

## Temporary Solution

For quick testing without creating custom icons, you can use emoji-based icons or Unicode characters as temporary placeholders. The app will still function, just without polished branding.

## Need Help?

- Can't find the right icon? Try searching: "chat", "notes", "messaging", "communication"
- Need free commercial use? Filter by "Free for commercial use" on Flaticon
- Want something unique? Hire a designer on Fiverr or 99designs for ~$5-20
