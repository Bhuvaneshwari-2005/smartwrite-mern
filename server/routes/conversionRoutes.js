import { Router } from 'express';
import {
  clearConversions,
  createConversion,
  createHandwritingPdf,
  deleteConversion,
  extractDocumentText,
  exportDocx,
  getConversionById,
  getConversions,
  getStudioOptions,
  runOcr,
  updateConversion,
} from '../controllers/conversionController.js';
import { uploadDocument, uploadImage } from '../middleware/upload.js';

const router = Router();

// Studio capability metadata & processing routes
router.get('/options', getStudioOptions);
router.post('/ocr', uploadImage.single('file'), runOcr);
router.post('/extract-text', uploadDocument.single('file'), extractDocumentText);
router.post('/handwriting', createHandwritingPdf);
router.post('/export-docx', exportDocx);

// Full CRUD for Conversion history
router.route('/').get(getConversions).post(createConversion).delete(clearConversions);
router.route('/:id').get(getConversionById).patch(updateConversion).delete(deleteConversion);

export default router;
