# Canvas Board Setup Guide

## Files Created

1. **components/CanvasBoard.jsx** - Main canvas component with upload, undo/redo, toolbar
2. **components/CanvasItem.jsx** - Individual draggable/resizable item component
3. **hooks/useCanvasBoard.js** - State management hook with Supabase integration
4. **app/canvas/page.js** - Example page for canvas functionality
5. **canvas_schema.sql** - Supabase table schema with RLS policies

## Installation

```bash
pnpm add react-rnd
```

## Supabase Setup

1. Run the SQL from `canvas_schema.sql` in your Supabase SQL editor
2. Verify the `canvas_items` table is created with RLS enabled

## Features

- **Image Upload**: Click "Upload Image" button to add images
- **Drag & Resize**: Click and drag to move, drag corners to resize
- **Layer Management**: Click image to bring it to front
- **Delete**: Hover over image and click the X button
- **Undo/Redo**: Use toolbar buttons
- **Auto-Save**: All changes saved to Supabase automatically
- **Bounds**: Images constrained within canvas area

## Usage

```jsx
import { CanvasBoard } from '@/components/CanvasBoard';

export default function Page() {
  return <CanvasBoard userId={userId} />;
}
```

## State Structure

```javascript
{
  id: string,        // Unique identifier
  src: string,       // Base64 or image URL
  x: number,         // X position
  y: number,         // Y position
  width: number,     // Width in pixels
  height: number,    // Height in pixels
  zIndex: number     // Layer order
}
```

## API Endpoints (Hooks)

- `addItem(src, x, y, width, height)` - Add new image
- `updateItem(id, updates)` - Update position/size
- `deleteItem(id)` - Remove image
- `bringToFront(id)` - Bring to front
- `undo()` - Undo last action
- `redo()` - Redo last action
- `items` - Current items array
- `loading` - Loading state
- `canUndo`, `canRedo` - Undo/redo availability

## Customization

### Colors
Edit color classes in CanvasBoard.jsx and CanvasItem.jsx:
- `bg-gradient-to-br from-gray-900 to-black` - Board background
- `ring-2 ring-blue-500` - Selected item border
- `bg-red-500` - Delete button

### Sizes
- Default image: 300x300px (change in CanvasBoard.jsx `addItem(src)` call)
- Board padding/margins in Tailwind classes

### Storage
Currently uses base64 data URLs. For Supabase Storage integration:
1. Upload file to storage bucket
2. Get signed URL
3. Store URL in `canvas_items.src`
