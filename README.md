# SmartWrite MERN Pro — Handwriting OCR & Cursive PDF Studio

SmartWrite MERN Pro is a full-stack MERN web application for bidirectional handwriting workflows: extracting editable digital text from handwritten images using **Tesseract.js (WASM)**, generating realistic multi-page cursive A4 PDFs from digital text using **PDFKit** and bundled TrueType fonts, and managing conversion history in **MongoDB Atlas**.

---

## Core Features

- **Handwriting to Digital Text (OCR Studio)**
  - Upload handwritten notes (`PNG`, `JPG`, `JPEG`, `WEBP`, up to 10 MB) with Multer upload validation and automatic temporary file cleanup.
  - Pure Node.js OCR powered by **Tesseract.js (WASM)** with zero native system binary dependencies.
  - Live character count, word count, estimated read time, text case/cleanup controls, clipboard copy, `.TXT` / `.DOCX` export, and one-click handoff to the Handwriting Studio.
- **Digital Text to Handwriting PDF (Cursive PDF Studio)**
  - Paste text directly or upload `.txt` / `.pdf` documents.
  - Choose from **4 bundled TrueType handwriting fonts** (`Caveat`, `Indie Flower`, `Dancing Script`, `Patrick Hand`), **5 pen ink colors**, **4 paper styles** (Lined Notebook Paper, Clean Blank Paper, Vintage Warm Parchment, Grid/Math Paper), and **3 handwriting sizes** (`28px`, `34px`, `40px`).
  - Live A4 page preview inspector and multi-page PDF download powered by **PDFKit**.
- **Persistent Conversion History & Audit Logs**
  - Full CRUD backed by **MongoDB Atlas** and Mongoose.
  - Real-time stats (Total Records, OCR Scans, Handwriting PDFs), category filters, search, pin/unpin, inline edit, copy, reopen in studio, PDF re-download, single-record deletion, and bulk clear.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React, Vite, Tailwind CSS, React Router, Axios |
| **Backend** | Node.js, Express.js, Multer, Tesseract.js (WASM), PDFKit, docx |
| **Database** | MongoDB Atlas, Mongoose |
| **Testing** | Node.js built-in test runner (`node:test`) |
| **AI-Assisted Workflow** | Code0 (`frigga.code0` / CodeZero) with GitHub Copilot CLI |

---

## Project Structure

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
│   ├── server.js
│   └── .env.example
└── Screenshots/                   # Application UI screenshots
```

---

## Getting Started (Local Setup)

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB Atlas cluster (or local MongoDB URI)

### 1. Clone the Repository
```bash
git clone [https://github.com/Bhuvaneshwari-2005/smartwrite-mern.git](https://github.com/Bhuvaneshwari-2005/smartwrite-mern.git)
cd smartwrite-mern
```

### 2. Configure & Start the Backend
```bash
cd server
npm install
```

Create `server/.env` based on `server/.env.example`:
```env
PORT=5000
MONGODB_URI=your_mongodb_atlas_connection_string
CLIENT_URL=http://localhost:5173
```

Start the Express server:
```bash
npm run dev
```
The API will run on `http://localhost:5000` (health check: `GET /api/health`).

### 3. Configure & Start the Frontend
Open a second terminal:
```bash
cd client
npm install
```

*(Optional)* Create `client/.env` from `client/.env.example` if overriding the default API URL (`http://localhost:5000`).

Start the Vite dev server:
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

### 4. Run Automated API Tests
With the backend server running on port `5000`, run:
```bash
cd server
npm test
```
This runs `server/tests/api.test.js` using Node's native `node:test` runner to verify `GET /api/health` and the `/api/conversions` CRUD lifecycle.

---

## Code0 (CodeZero) AI-Assisted Development Log

During development and verification of SmartWrite MERN Pro, **Code0 (`frigga.code0`)** was used inside VS Code (connected via GitHub Copilot CLI) to inspect the codebase, resolve real UI/backend issues caught during manual testing, and add automated test coverage:

1. **OCR Engine Label Alignment (`client/src/pages/OcrStudioPage.jsx`)**
   - **Issue Found:** The badge next to *Extracted Digital Text* displayed `Gemini Vision`, conflicting with the actual `Tesseract.js (WASM)` engine implemented in `server/services/ocrService.js`.
   - **Code0 Fix:** Cross-checked `ocrService.js` and `OcrStudioPage.jsx` and updated the OCR result badge to accurately display **Tesseract.js**.
2. **Pen Ink Palette Layout Fix (`client/src/pages/HandwritingStudioPage.jsx`)**
   - **Issue Found:** Several Pen Ink Palette button labels were truncating with ellipses (`Blue Ballp...`, `Midnight ...`, `Vibrant G...`).
   - **Code0 Fix:** Refactored the ink palette button layout to stack the ink color swatch above a wrapped label so all 5 ink names render cleanly without clipping.
3. **Backend Input Validation & Error Handling (`server/controllers/conversionController.js`)**
   - **Issue Found:** Edge cases such as whitespace-only inputs, unsupported options, invalid query parameters, and malformed MongoDB ObjectIds needed consistent error responses.
   - **Code0 Fix:** Hardened `conversionController.js` to return clean `400` and `404` JSON responses for blank fields, invalid types/options, invalid IDs, and missing records.
4. **Automated API Test Suite (`server/tests/api.test.js` & `server/package.json`)**
   - **Code0 Addition:** Created an integration test suite using Node's built-in `node:test` runner covering `GET /api/health` and `/api/conversions` CRUD endpoints, added an `npm test` script to `server/package.json`, and verified all tests pass (`2/2 passed`).

---

## Screenshots

### Home Dashboard
![SmartWrite Home](Screenshots/HOME.png)

### Handwriting to Digital Text (OCR Studio)
![SmartWrite OCR Studio](Screenshots/OCR.png)

### Digital Text to Handwriting PDF (Cursive PDF Studio)
![SmartWrite Handwriting Studio](Screenshots/Handwritting.png)

### MongoDB Conversion History & Logs
![SmartWrite History](Screenshots/History.png)

---

## Application Architecture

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

---

## AI Development Experience (Code0)

I used the **Code0 (`frigga.code0`)** VS Code extension (with GitHub Copilot CLI) during development and debugging to inspect files, fix UI and backend bugs, and write API tests. After every edit, I independently verified the changes using `git diff`, tested the live app in the browser, and ran the automated test suite (`npm test`) to confirm everything worked cleanly.

- **Task 1 (OCR Badge):** Code0 located the mismatched label across frontend and backend; I verified the diff and confirmed the OCR page shows **Tesseract.js**.
- **Task 2 (Ink Palette Layout):** Code0 refactored the button layout; I verified all 5 ink names display without clipping in the browser.
- **Task 3 (Backend Validation):** Code0 added input and ID checks in `conversionController.js`; I tested invalid requests and confirmed clean `400`/`404` JSON responses.
- **Task 4 (API Tests):** Code0 created `server/tests/api.test.js` and added `npm test`; I ran the suite against the running server and verified **2/2 tests passed**.

---

## Known Limitations

- **OCR Accuracy:** Handwriting recognition accuracy depends on image lighting, contrast, and legibility when using Tesseract.js.
- **First-Time OCR Delay:** The first OCR scan downloads Tesseract language data, making the initial request slower than subsequent scans.
- **Authentication:** The app is currently a single-workspace tool without user login/authentication.
- **Local Testing Prerequisite:** Automated API tests (`npm test`) expect the backend server to be running locally on port `5000`.