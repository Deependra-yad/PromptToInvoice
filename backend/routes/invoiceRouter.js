import express from 'express';

import { requireAuth } from '../middleware/requireAuth.js';
import {
  createInvoice,
  deleteInvoice,
  duplicateInvoice,
  getInvoiceById,
  getInvoices,
  updateInvoice,
  updateInvoiceStatus,
} from '../controllers/invoiceController.js';

const invoiceRouter = express.Router();

invoiceRouter.use(requireAuth);

invoiceRouter.get("/", getInvoices);
invoiceRouter.get("/:id", getInvoiceById);
invoiceRouter.post("/", createInvoice);
invoiceRouter.post("/:id/duplicate", duplicateInvoice);
invoiceRouter.patch("/:id/status", updateInvoiceStatus);
invoiceRouter.put("/:id", updateInvoice);
invoiceRouter.delete("/:id", deleteInvoice);

export default invoiceRouter;
