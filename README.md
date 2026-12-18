# SmartWrite MERN Pro — Handwriting OCR & Cursive PDF Studio

SmartWrite MERN Pro is a full-stack MERN web application for bidirectional handwriting workflows: extracting editable digital text from handwritten images using **Tesseract.js (WASM)**, generating multi-page cursive A4 PDFs from digital text using **PDFKit** and bundled TrueType fonts, and managing conversion history in **MongoDB Atlas**.

---

## 1. Features and Functionality

- **Handwriting to Digital Text (OCR Studio)**
  - Upload handwritten notes (`PNG`, `JPG`, `JPEG`, `WEBP`, up to 10 MB) with Multer upload validation and automatic temporary file cleanup.
  - Pure Node.js OCR powered by **Tesseract.js (WASM)** without requiring native system OCR binaries.
  - Live character count, word count, estimated read time, text case/cleanup controls, clipboard copy, `.TXT` / `.DOCX` export, and one-click handoff to the Handwriting Studio.
- **Digital Text to Handwriting PDF (Cursive PDF Studio)**
  - Paste text directly or upload `.txt` / `.pdf` documents.
  - Choose from **4 bundled TrueType handwriting fonts** (`Caveat`, `Indie Flower`, `Dancing Script`, `Patrick Hand`), **5 pen ink colors**, **4 paper styles** (Lined Notebook Paper, Clean Blank Paper, Vintage Warm Parchment, Grid/Math Paper), and **3 handwriting sizes** (`28px`, `34px`, `40px`).
  - Live A4 page preview inspector and multi-page PDF download powered by **PDFKit**.
- **Persistent Conversion History & Logs**
  - Full CRUD backed by **MongoDB Atlas** and Mongoose.
  - Real-time stats (Total Records, OCR Scans, Handwriting PDFs), category filters, search, pin/unpin, inline edit, copy, reopen in studio, PDF re-download, single-record deletion, and bulk clear.
- **Input Validation & Error Handling**
  - Consistent `400` and `404` JSON error responses for blank fields, invalid types, unsupported options, malformed MongoDB ObjectIds, invalid query parameters, and missing records.

---

## 2. Technologies Used

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React, Vite, Tailwind CSS, React Router, Axios |
| **Backend** | Node.js, Express.js, Multer, Tesseract.js (WASM), PDFKit, docx |
| **Database** | MongoDB Atlas, Mongoose |
| **Testing** | Node.js built-in test runner (`node:test`) |
| **AI-Assisted Workflow** | Code0 (`frigga.code0` / CodeZero) with GitHub Copilot CLI |

---

## 3. Application Architecture

### Request & Data Flow

```text
React + Vite Frontend (client/)
        │  Axios HTTP requests (JSON / multipart form-data)
        ▼
Express.js REST API (server/)
   ├── Multer Upload & Validation Middleware
   ├── OCR Service (Tesseract.js WASM)
   ├── Handwriting PDF & DOCX Services (PDFKit, docx)
   └── Mongoose ODM ──► MongoDB Atlas (Conversion History)
```

### Project Structure

```text
smartwrite_mern/
├── client/                        # React + Vite frontend
│   ├── src/
│   │   ├── api/client.js          # Axios API client
│   │   ├── components/Layout.jsx  # Navigation shell & engine status indicator
│   │   ├── context/ToastContext.jsx
│   │   └── pages/
│   │       ├── HomePage.jsx
│   │       ├── OcrStudioPage.jsx
│   │       ├── HandwritingStudioPage.jsx
│   │       └── HistoryPage.jsx
│   └── .env.example
├── server/                        # Express + MongoDB backend
│   ├── config/db.js               # MongoDB Atlas connection
│   ├── controllers/conversionController.js
│   ├── fonts/                     # Bundled TTF cursive fonts
│   ├── middleware/
│   │   ├── errorHandler.js
│   │   └── upload.js
│   ├── models/Conversion.js       # Mongoose schema
│   ├── routes/conversionRoutes.js
│   ├── services/
│   │   ├── docxService.js
│   │   ├── ocrService.js
│   │   ├── pdfService.js
│   │   └── textExtractService.js
│   ├── tests/api.test.js          # Automated API health & CRUD tests
│   ├── package.json
│   ├── server.js
│   └── .env.example
└── Screenshots/                   # Application UI screenshots
```

---

## 4. Setup and Installation

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB Atlas cluster (or local MongoDB URI)

### Step 1: Clone the Repository
```bash
git clone [https://github.com/Bhuvaneshwari-2005/smartwrite-mern.git](https://github.com/Bhuvaneshwari-2005/smartwrite-mern.git)
cd smartwrite-mern
```

### Step 2: Install & Configure the Backend
```bash
cd server
npm install
```

Create `server/.env` using `server/.env.example` as a reference:
```env
PORT=5000
MONGODB_URI=your_mongodb_atlas_connection_string
CLIENT_URL=http://localhost:5173
```

### Step 3: Install & Configure the Frontend
In a second terminal:
```bash
cd client
npm install
```

*(Optional)* Create `client/.env` from `client/.env.example` if overriding the default API URL (`http://localhost:5000`).

---

## 5. Running the Application & Tests

### Start the Backend Server
```bash
cd server
npm run dev
```
The Express API runs at `http://localhost:5000` (health check: `GET /api/health`).

### Start the Frontend Dev Server
In a second terminal:
```bash
cd client
npm run dev
```
Open `http://localhost:5173` in your browser.

### Run Automated API Tests
With the backend server running on port `5000`, run:
```bash
cd server
npm test
```
This executes `server/tests/api.test.js` using Node's built-in `node:test` runner to validate `GET /api/health` and the `/api/conversions` CRUD endpoints.

---

## 6. Screenshots

### Home Dashboard
![SmartWrite Home](Screenshots/HOME.png)

### Handwriting to Digital Text (OCR Studio)
![SmartWrite OCR Studio](Screenshots/OCR.png)

### Digital Text to Handwriting PDF (Cursive PDF Studio)
![SmartWrite Handwriting Studio](Screenshots/Handwritting.png)

### MongoDB Conversion History & Logs
![SmartWrite History](Screenshots/History.png)

---

## 7. AI Development Experience (Code0)

I used the **Code0 (`frigga.code0`)** VS Code extension (connected via GitHub Copilot CLI) during development, debugging, and testing of SmartWrite MERN Pro. Because Code0 works directly against the workspace Git repository, it was helpful for tracing issues across both `client/` and `server/`, making targeted edits, and scaffolding automated tests.

After each Code0 task, I checked the modified files and diffs in VS Code, confirmed no unintended files (such as `.env`) were touched via `git status`, tested the relevant workflows, and reviewed the automated test output before committing.

### Specific Tasks Completed with Code0 (4 Activities)

#### 1. Application Understanding & OCR Engine Label Fix (`client/src/pages/OcrStudioPage.jsx`)
- **How Code0 helped:** Searched both `client/src/pages/OcrStudioPage.jsx` and `server/services/ocrService.js`, confirmed the backend runs **Tesseract.js** rather than Gemini Vision, and updated the badge next to *Extracted Digital Text* (9 tools, 49s).
- **What I independently verified:** Reviewed Code0's file diff and confirmed the label matches `ocrService.js` with no unintended changes to the rest of the OCR Studio page.
- **Final outcome:** The OCR result badge accurately displays **Tesseract.js**.

#### 2. UI Component Refactoring — Pen Ink Palette (`client/src/pages/HandwritingStudioPage.jsx`)
- **How Code0 helped:** Located the Pen Ink Palette markup and styling classes, then refactored the 5 buttons to stack the ink swatch above a wrapped label instead of truncating the ink names (10 tools, 1m 2s).
- **What I independently verified:** Checked the diff in `HandwritingStudioPage.jsx` and verified the updated layout displays all 5 full ink names without clipping.
- **Final outcome:** All 5 Pen Ink Palette button labels render cleanly and legibly.

#### 3. Debugging & Backend Input Validation (`server/controllers/conversionController.js`)
- **How Code0 helped:** Audited `server/controllers/conversionController.js` for missing validation checks and added consistent `400`/`404` JSON error handling for blank fields, invalid data types, unsupported options, malformed MongoDB IDs, invalid query parameters, and missing resources (27 tools, 2m 49s).
- **What I independently verified:** Reviewed the updated controller logic and checked that invalid inputs and missing records return structured `400`/`404` JSON responses rather than unhandled errors.
- **Final outcome:** Cleaner, more predictable request validation and error responses across the conversion APIs.

#### 4. Automated API Test Suite (`server/tests/api.test.js` & `server/package.json`)
- **How Code0 helped:** Created an integration test suite in `server/tests/api.test.js` using Node's built-in `node:test` runner to verify `GET /api/health` and `/api/conversions` CRUD endpoints against `http://localhost:5000`, and added the `npm test` script to `server/package.json` (16 tools, 1m 50s).
- **What I independently verified:** Inspected the created test file and `package.json` changes and verified the test validation run reported **2/2 tests passed**.
- **Final outcome:** Repeatable automated health and CRUD API tests runnable via `npm test` inside `server/`.

---

## 8. Known Limitations

- **OCR Accuracy:** Handwriting recognition quality with Tesseract.js varies with image lighting, contrast, angle, and handwriting clarity.
- **First-Time OCR Delay:** The initial OCR scan downloads Tesseract language data, so the first request typically takes longer than subsequent scans.
- **No User Authentication:** The app currently runs as a single-workspace tool without login/account isolation.
- **Test Server Prerequisite:** Running `npm test` inside `server/` expects the backend API server to already be running locally on `http://localhost:5000`.