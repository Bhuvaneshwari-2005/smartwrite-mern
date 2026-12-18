# SmartWrite Pro (MERN Edition)

A pure MERN stack (MongoDB, Express.js, React.js, Node.js) handwriting & digital text conversion studio featuring the Light Crystal Glassmorphism interface.

## Architecture

- **`server/`** — Node.js + Express.js + Mongoose backend:
  - **OCR Engine (`tesseract.js`)**: Pure JavaScript/WASM optical character recognition on uploaded `.png`, `.jpg`, `.jpeg`, and `.webp` images (up to 10 MB via `multer`).
  - **Handwriting PDF Studio (`pdfkit`)**: Multi-page A4 handwriting PDF generator using bundled `.ttf` fonts (`Caveat`, `Indie Flower`, `Dancing Script`, `Patrick Hand`) in `server/fonts/`, ink palettes, and notebook paper styles (`lined`, `blank`, `parchment`, `grid`).
  - **Document Tools**: `.txt` / `.pdf` text extraction (`pdf-parse`) and formatted `.docx` Word export (`docx`).
  - **MongoDB Persistence (`Conversion` model)**: Full CRUD (`GET`, `POST`, `PATCH`, `DELETE`) with Mongoose schema validation and centralized Express error handling.
- **`client/`** — React 19 + Vite + React Router + Axios + Tailwind CSS frontend:
  - **Home** (`/`): Overview & live conversion simulation showcase
  - **OCR Studio** (`/to-digital`): Drag-and-drop image upload, inline OCR processing, text transforms, `.txt` / `.docx` export, and transfer to Handwriting Studio
  - **Handwriting PDF Studio** (`/to-handwriting`): Text input / `.txt` & `.pdf` upload, font/ink/paper controls, and interactive A4 page carousel + PDF preview
  - **Conversion History** (`/history`): Search, filter, create, edit, pin, re-download, and delete MongoDB conversion logs

## Setup

### 1. Configure Environment Variables
Copy the example env files and adjust as needed:
- `server/.env.example` -> `server/.env` (`PORT`, `MONGODB_URI`, `CLIENT_URL`)
- `client/.env.example` -> `client/.env` (`VITE_API_URL`)

### 2. Install & Run Server
```bash
cd server
npm install
npm run dev
```

### 3. Install & Run Client
```bash
cd client
npm install
npm run dev
```

## REST API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Health check, MongoDB state, and bundled font status |
| `GET` | `/api/conversions/options` | Available handwriting fonts, ink colors, and paper styles |
| `POST` | `/api/conversions/ocr` | Upload image (`file`), run `tesseract.js` OCR, and save to MongoDB |
| `POST` | `/api/conversions/extract-text` | Extract plain text from `.txt` or `.pdf` |
| `POST` | `/api/conversions/handwriting` | Generate multi-page A4 handwriting PDF and save to MongoDB |
| `POST` | `/api/conversions/export-docx` | Export text as formatted `.docx` document |
| `GET` | `/api/downloads/:filename` | Serve or download generated PDF |
| `GET` | `/api/conversions` | List/search/filter conversion history + summary metrics |
| `GET` | `/api/conversions/:id` | Fetch single conversion record |
| `POST` | `/api/conversions` | Create conversion record |
| `PATCH` | `/api/conversions/:id` | Update `title`, `text`, or `isPinned` |
| `DELETE` | `/api/conversions/:id` | Delete a single conversion record |
| `DELETE` | `/api/conversions` | Clear all conversion history |
