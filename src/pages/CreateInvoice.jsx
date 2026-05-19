import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import EmptyState from '../components/common/EmptyState';
import PageHeader from '../components/common/PageHeader';
import AddItemModal from '../components/ui/AddItemModal';
import AddPartyModal from '../components/ui/AddPartyModal';
import AddPrefixModal from '../components/ui/AddPrefixModal';
import SupplierDetailsModal from '../components/ui/SupplierDetailsModal';
import TermsConditionModal from '../components/ui/TermsConditionModal';
import { E_INVOICE_STATE_OPTIONS, E_INVOICE_UNIT_OPTIONS, GST_STATE_CODE_BY_NAME } from '../constants/eInvoiceMasters';
import { api } from '../services/api';
import { formatCurrency } from '../utils/export';
import { useResource } from '../hooks/useResource';
import LineItemsTable from '../components/LineItemsTable';

function blankLineItem() {
  return {
    itemId: '',
    itemName: '',
    isService: false,
    description: '',
    hsnSac: '',
    quantity: 1,
    unit: 'PCS',
    price: 0,
    taxRate: 18,
    discount: 0,
  };
}

function blankBankDetails() {
  return {
    label: '',
    bankName: '',
    accountHolderName: '',
    accountNumber: '',
    ifscCode: '',
    upiId: '',
    branchName: '',
    swiftCode: '',
    ibanNumber: '',
    additionalDetails: '',
  };
}

function blankOtherCharge() {
  return {
    name: '',
    amount: '',
  };
}

function calculateLineItem(item) {
  const quantity = Number(item.quantity || 0);
  const price = Number(item.price || 0);
  const discount = Number(item.discount || 0);
  const taxRate = Number(item.taxRate || 0);
  const taxableValue = Math.max(0, quantity * price - discount);
  const totalAmount = taxableValue + (taxableValue * taxRate) / 100;
  return { taxableValue, totalAmount };
}

function calculateInvoiceLevelDiscount(discount, baseAmount) {
  const value = Math.max(0, Number(discount?.value || 0));
  if (!value) return 0;
  if (discount?.type === 'percentage') {
    return Math.min(baseAmount, (baseAmount * Math.min(value, 100)) / 100);
  }
  return Math.min(baseAmount, value);
}

function buildInvoicePayload(form, transportMode, { isEditMode = false } = {}) {
  const items = form.items.map((item) => {
    const computed = calculateLineItem(item);
    return { ...item, ...computed };
  });
  const subtotal = items.reduce((sum, item) => sum + Number(item.taxableValue || 0), 0);
  const taxAmount = items.reduce((sum, item) => sum + ((Number(item.taxableValue || 0) * Number(item.taxRate || 0)) / 100), 0);
  const otherCharges = (form.otherCharges || [])
    .map((charge) => ({
      name: String(charge.name || '').trim(),
      amount: Math.max(0, Number(charge.amount || 0)),
    }))
    .filter((charge) => charge.name || charge.amount > 0);
  const otherChargesAmount = otherCharges.reduce((sum, charge) => sum + charge.amount, 0);
  const discountBaseAmount = subtotal + taxAmount + otherChargesAmount;
  const invoiceDiscountAmount = calculateInvoiceLevelDiscount(form.invoiceDiscount, discountBaseAmount);
  return {
    invoiceNumber: isEditMode ? form.invoiceNumber : undefined,
    invoicePrefix: form.invoicePrefix,
    documentType: form.documentType,
    invoiceDate: form.invoiceDate,
    dueDate: form.dueDate,
    buyer: form.buyer,
    buyerName: form.buyer?.contactPerson || form.buyerName,
    buyerCompany: form.buyer?.companyName || form.buyerCompany,
    status: form.status,
    supplyType: form.supplyType,
    transportMode,
    lrNumber: form.lrNumber,
    lrDate: form.lrDate,
    vehicleNumber: form.vehicleNumber,
    approxDistanceKm: form.approxDistanceKm,
    poNumber: form.poNumber,
    poDate: form.poDate,
    challanNo: form.challanNo,
    eWaybillNo: form.eWaybillNo,
    salesPerson: form.salesPerson,
    placeOfSupply: form.placeOfSupply,
    supplyDate: form.supplyDate,
    reverseCharge: form.reverseCharge,
    termsId: form.termsId ? Number(form.termsId) : null,
    signatureImageId: form.signatureImageId ? Number(form.signatureImageId) : null,
    bankDetailsId: form.bankDetailsId ? Number(form.bankDetailsId) : null,
    bankDetails: form.bankDetails,
    notes: form.notes,
    paidAmount: form.paidAmount,
    subtotal,
    taxAmount,
    discountAmount: items.reduce((sum, item) => sum + Number(item.discount || 0), 0) + invoiceDiscountAmount,
    invoiceDiscount: form.invoiceDiscount,
    invoiceDiscountAmount,
    otherCharges,
    otherChargesAmount,
    totalAmount: Math.max(0, discountBaseAmount - invoiceDiscountAmount),
    items,
  };
}

function desktopChipClass(active) {
  return active
    ? 'border-primary bg-primary-container text-primary'
    : 'border-border bg-white text-gray-500 hover:bg-gray-50';
}

const SUPPLY_TYPES = ['B2B', 'SEZWP', 'SEZWOP', 'EXPWP', 'EXPWOP', 'DEXP'];
const OTHER_CHARGE_NAMES = ['Service charge', 'Delivery charge', 'Making charge', 'Labour charge', 'Loading charge', 'Insurance', 'Freight'];
const DOCUMENT_TYPES = [
  { value: 'INV', label: 'Invoice' },
  { value: 'CRN', label: 'Credit Note' },
  { value: 'DBN', label: 'Debit Note' },
];
const GSTIN_PATTERN = /^[0-9]{2}[0-9A-Z]{13}$/;
const BUYER_GSTIN_PATTERN = /^([0-9]{2}[0-9A-Z]{13}|URP)$/;
const HSN_PATTERN = /^(?!0+$)([0-9]{4}|[0-9]{6}|[0-9]{8})$/;
const PIN_PATTERN = /^[1-9][0-9]{5}$/;

function normalizeUpper(value) {
  return String(value || '').trim().toUpperCase();
}

function deriveStateCodeFromProfile(profile = {}) {
  const safeProfile = profile || {};
  const gstin = normalizeUpper(safeProfile.gstin);
  if (GSTIN_PATTERN.test(gstin)) return gstin.slice(0, 2);
  return GST_STATE_CODE_BY_NAME[normalizeUpper(safeProfile.state)] || '';
}

function canPreviewImage(value) {
  const text = String(value || '');
  return text.startsWith('data:image/') && text.length < 300000;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Unable to read file'));
    reader.readAsDataURL(file);
  });
}

export default function CreateInvoice() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const [invoiceType, setInvoiceType] = useState('tax');
  const [transportMode, setTransportMode] = useState('road');
  const [openOptionalSections, setOpenOptionalSections] = useState({
    supplier: false,
    supply: false,
    transport: false,
    bank: true,
    compliance: false,
    terms: false,
  });
  const [prefixInput, setPrefixInput] = useState('');
  const [prefixModalOpen, setPrefixModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [buyerModalOpen, setBuyerModalOpen] = useState(false);
  const [buyerModalInitialData, setBuyerModalInitialData] = useState(null);
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [itemModalInitialData, setItemModalInitialData] = useState(null);
  const [itemModalTargetIndex, setItemModalTargetIndex] = useState(null);
  const [supplierModalOpen, setSupplierModalOpen] = useState(false);
  const [termModalOpen, setTermModalOpen] = useState(false);
  const [selectedTermId, setSelectedTermId] = useState('');
  const [selectedSignatureImageId, setSelectedSignatureImageId] = useState('');
  const [selectedBankDetailsId, setSelectedBankDetailsId] = useState('');
  const [bankSaving, setBankSaving] = useState(false);
  const [bankSaveMessage, setBankSaveMessage] = useState('');
  const [signatureUploadError, setSignatureUploadError] = useState('');
  const [signatureEnabled, setSignatureEnabled] = useState(true);
  const [signaturePreviewDataUrl, setSignaturePreviewDataUrl] = useState('');
  const termsSelectRef = useRef(null);
  const signatureInputRef = useRef(null);
  const [form, setForm] = useState({
    invoiceNumber: '',
    invoicePrefix: '',
    documentType: 'INV',
    invoiceDate: new Date().toISOString().slice(0, 10),
    dueDate: new Date().toISOString().slice(0, 10),
    buyer: null,
    buyerName: '',
    buyerCompany: '',
    status: 'draft',
    paidAmount: 0,
    notes: '',
    poNumber: '',
    poDate: '',
    challanNo: '',
    eWaybillNo: '',
    salesPerson: '',
    lrNumber: '',
    lrDate: '',
    vehicleNumber: '',
    approxDistanceKm: '',
    placeOfSupply: '',
    supplyDate: '',
    reverseCharge: false,
    supplyType: 'B2B',
    invoiceDiscount: { type: 'amount', value: '' },
    otherCharges: [],
    termsId: '',
    signatureImageId: '',
    bankDetailsId: '',
    bankDetails: blankBankDetails(),
    items: [blankLineItem()],
  });
  const selectedBuyer = form.buyer;

  const buyersResource = useResource(() => api.listBuyers(), []);
  const itemsResource = useResource(() => api.listItems(), []);
  const hsnSacResource = useResource(() => api.listHsnSacCodes(), []);
  const invoiceTermsResource = useResource(() => api.listInvoiceTerms(), []);
  const signatureImagesResource = useResource(() => api.listSignatureImages(), []);
  const bankDetailsResource = useResource(() => api.listBankDetails(), []);
  const prefixesResource = useResource(() => api.listInvoicePrefixes(), []);
  const supplierResource = useResource(() => api.companyProfile(), []);
  const invoiceResource = useResource(() => (editId ? api.getInvoice(editId) : Promise.resolve(null)), [editId]);

  const buyers = useMemo(() => buyersResource.data ?? [], [buyersResource.data]);
  const catalog = useMemo(() => itemsResource.data ?? [], [itemsResource.data]);
  const hsnSacCodes = useMemo(() => hsnSacResource.data ?? [], [hsnSacResource.data]);
  const invoiceTerms = useMemo(() => invoiceTermsResource.data ?? [], [invoiceTermsResource.data]);
  const signatureImages = useMemo(() => signatureImagesResource.data ?? [], [signatureImagesResource.data]);
  const bankDetailsOptions = useMemo(() => bankDetailsResource.data ?? [], [bankDetailsResource.data]);
  const prefixes = useMemo(() => prefixesResource.data ?? [], [prefixesResource.data]);
  const selectedTerm = useMemo(
    () => invoiceTerms.find((entry) => String(entry.id) === String(selectedTermId || form.termsId)) || null,
    [form.termsId, invoiceTerms, selectedTermId],
  );
  const selectedSignatureImage = useMemo(
    () => signatureImages.find((entry) => String(entry.id) === String(selectedSignatureImageId || form.signatureImageId)) || null,
    [form.signatureImageId, selectedSignatureImageId, signatureImages],
  );
  const selectedBankDetails = useMemo(
    () => bankDetailsOptions.find((entry) => String(entry.id) === String(selectedBankDetailsId || form.bankDetailsId)) || null,
    [bankDetailsOptions, form.bankDetailsId, selectedBankDetailsId],
  );
  const supplierProfile = useMemo(
    () => (supplierResource.data && !Array.isArray(supplierResource.data) ? supplierResource.data : null),
    [supplierResource.data],
  );
  const selectedPrefix = useMemo(() => prefixes.find((entry) => entry.prefix === form.invoicePrefix) || prefixes[0] || null, [form.invoicePrefix, prefixes]);
  const previewInvoiceNumber = editId
    ? form.invoiceNumber
    : selectedPrefix?.preview || `${form.invoicePrefix || 'INV'}-0001`;

  const handleAddPrefix = async () => {
    const prefix = prefixInput.trim();
    if (!prefix) return;
    await api.createInvoicePrefix({ prefix });
    const latestPrefixes = await api.listInvoicePrefixes();
    prefixesResource.setData(latestPrefixes);
    setForm((current) => ({ ...current, invoicePrefix: prefix.toUpperCase(), invoiceNumber: `${prefix.toUpperCase()}-0001` }));
    setPrefixInput('');
  };

  useEffect(() => {
    if (!editId) return;
    const invoice = invoiceResource.data;
    if (!invoice) return;

    setForm((current) => ({
      ...current,
      invoiceNumber: invoice.invoiceNumber,
      invoicePrefix: invoice.invoicePrefix || invoice.invoiceNumber?.split('-').slice(0, -1).join('-') || 'INV',
      documentType: invoice.documentType || 'INV',
      invoiceDate: invoice.invoiceDate,
      dueDate: invoice.dueDate || invoice.invoiceDate,
      buyer: buyers.find((buyer) => buyer.companyName === invoice.buyerCompany) || null,
      buyerName: invoice.buyerName,
      buyerCompany: invoice.buyerCompany,
      status: invoice.status,
      paidAmount: invoice.paidAmount || 0,
      notes: invoice.notes || '',
      supplyType: invoice.supplyType || 'B2B',
      termsId: invoice.termsId ? String(invoice.termsId) : '',
      signatureImageId: invoice.signatureImageId ? String(invoice.signatureImageId) : '',
      bankDetailsId: invoice.bankDetailsId ? String(invoice.bankDetailsId) : '',
      bankDetails: invoice.bankDetails || blankBankDetails(),
      poNumber: invoice.poNumber || '',
      poDate: invoice.poDate || '',
      challanNo: invoice.challanNo || '',
      eWaybillNo: invoice.eWaybillNo || '',
      salesPerson: invoice.salesPerson || '',
      lrNumber: invoice.lrNumber || '',
      lrDate: invoice.lrDate || '',
      vehicleNumber: invoice.vehicleNumber || '',
      approxDistanceKm: invoice.approxDistanceKm || '',
      placeOfSupply: (invoice.placeOfSupply || '').toUpperCase(),
      supplyDate: invoice.supplyDate || '',
      reverseCharge: Boolean(invoice.reverseCharge),
      invoiceDiscount: invoice.invoiceDiscount || { type: 'amount', value: '' },
      otherCharges: Array.isArray(invoice.otherCharges) && invoice.otherCharges.length
        ? invoice.otherCharges.map((charge) => ({
          name: charge.name || '',
          amount: charge.amount ?? '',
        }))
        : [],
      items: invoice.items?.length
        ? invoice.items.map((item) => ({
          itemId: item.itemId ? String(item.itemId) : '',
          itemName: item.itemName,
          isService: Boolean(item.isService),
          description: item.description || '',
          hsnSac: item.hsnSac || '',
          quantity: item.quantity,
          unit: item.unit || 'PCS',
          price: item.price,
          taxRate: item.taxRate,
          discount: item.discount || 0,
        }))
        : [blankLineItem()],
    }));
    setTransportMode(invoice.transportMode || 'road');
    setSelectedTermId(invoice.termsId ? String(invoice.termsId) : '');
    setSelectedSignatureImageId(invoice.signatureImageId ? String(invoice.signatureImageId) : '');
    setSelectedBankDetailsId(invoice.bankDetailsId ? String(invoice.bankDetailsId) : '');
  }, [buyers, editId, invoiceResource.data]);

  useEffect(() => {
    if (editId || !prefixes.length) return;
    setForm((current) => {
      if (current.invoicePrefix) return current;
      return { ...current, invoicePrefix: prefixes[0].prefix, invoiceNumber: prefixes[0].preview };
    });
  }, [editId, prefixes]);

  useEffect(() => {
    if (editId || !bankDetailsOptions.length) return;
    setForm((current) => {
      if (current.bankDetailsId || current.bankDetails?.accountNumber || current.bankDetails?.upiId) return current;
      const firstBank = bankDetailsOptions[0];
      setSelectedBankDetailsId(String(firstBank.id));
      return { ...current, bankDetailsId: String(firstBank.id), bankDetails: { ...blankBankDetails(), ...firstBank } };
    });
  }, [bankDetailsOptions, editId]);

  const totals = useMemo(() => {
    const payload = buildInvoicePayload(form, transportMode, { isEditMode: Boolean(editId) });
    return {
      subtotal: payload.subtotal,
      taxAmount: payload.taxAmount,
      otherCharges: payload.otherCharges,
      otherChargesAmount: payload.otherChargesAmount,
      invoiceDiscountAmount: payload.invoiceDiscountAmount,
      discountAmount: payload.discountAmount,
      totalAmount: payload.totalAmount,
    };
  }, [editId, form, transportMode]);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const toggleOptionalSection = (section) => {
    setOpenOptionalSections((current) => ({ ...current, [section]: !current[section] }));
  };

  const addOtherCharge = () => {
    setForm((current) => ({
      ...current,
      otherCharges: [...(current.otherCharges || []), blankOtherCharge()],
    }));
  };

  const updateOtherCharge = (index, field, value) => {
    setForm((current) => ({
      ...current,
      otherCharges: current.otherCharges.map((charge, chargeIndex) => (
        chargeIndex === index ? { ...charge, [field]: value } : charge
      )),
    }));
  };

  const removeOtherCharge = (index) => {
    setForm((current) => ({
      ...current,
      otherCharges: current.otherCharges.filter((_, chargeIndex) => chargeIndex !== index),
    }));
  };

  const updateInvoiceDiscount = (field, value) => {
    setForm((current) => ({
      ...current,
      invoiceDiscount: {
        type: current.invoiceDiscount?.type || 'amount',
        value: current.invoiceDiscount?.value || '',
        [field]: value,
      },
    }));
  };

  const selectTerm = (termId) => {
    setSelectedTermId(String(termId || ''));
    updateField('termsId', String(termId || ''));
  };

  const selectSignatureImage = (imageId) => {
    setSelectedSignatureImageId(String(imageId || ''));
    updateField('signatureImageId', String(imageId || ''));
    setSignaturePreviewDataUrl('');
  };

  const updateBankField = (field, value) => {
    setBankSaveMessage('');
    setForm((current) => ({
      ...current,
      bankDetails: {
        ...blankBankDetails(),
        ...(current.bankDetails || {}),
        [field]: ['ifscCode', 'swiftCode', 'ibanNumber'].includes(field) ? value.toUpperCase() : value,
      },
    }));
  };

  const selectBankDetails = (bankId) => {
    const bank = bankDetailsOptions.find((entry) => String(entry.id) === String(bankId));
    setSelectedBankDetailsId(String(bankId || ''));
    setBankSaveMessage('');
    setForm((current) => ({
      ...current,
      bankDetailsId: bank ? String(bank.id) : '',
      bankDetails: bank ? { ...blankBankDetails(), ...bank } : blankBankDetails(),
    }));
  };

  const clearBankDetails = () => {
    setSelectedBankDetailsId('');
    setBankSaveMessage('');
    setForm((current) => ({ ...current, bankDetailsId: '', bankDetails: blankBankDetails() }));
  };

  const saveBankDetails = async () => {
    setBankSaving(true);
    setBankSaveMessage('');
    try {
      const payload = form.bankDetails || blankBankDetails();
      const saved = form.bankDetailsId
        ? await api.updateBankDetails(form.bankDetailsId, payload)
        : await api.createBankDetails(payload);
      const latest = await api.listBankDetails();
      bankDetailsResource.setData(latest);
      setSelectedBankDetailsId(String(saved.id));
      setForm((current) => ({ ...current, bankDetailsId: String(saved.id), bankDetails: { ...blankBankDetails(), ...saved } }));
      setBankSaveMessage('Bank details saved.');
      return saved;
    } catch (saveError) {
      setBankSaveMessage(saveError instanceof Error ? saveError.message : 'Unable to save bank details.');
      return null;
    } finally {
      setBankSaving(false);
    }
  };

  const clearSignatureSelection = () => {
    setSelectedSignatureImageId('');
    updateField('signatureImageId', '');
    setSignaturePreviewDataUrl('');
  };

  const updateItem = (index, field, value) => {
    setForm((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) => (itemIndex === index ? { ...item, [field]: value } : item)),
    }));
  };

  const updateLineItem = (index, field, value) => updateItem(index, field, value);

  const addLineItem = () => {
    setForm((current) => ({ ...current, items: [...current.items, blankLineItem()] }));
  };

  const removeLineItem = (index) => {
    setForm((current) => {
      const nextItems = current.items.filter((_, itemIndex) => itemIndex !== index);
      return { ...current, items: nextItems.length ? nextItems : [blankLineItem()] };
    });
  };

  const onSelectBuyer = (buyerId) => {
    const buyer = buyers.find((entry) => String(entry.id) === String(buyerId));
    setForm((current) => ({
      ...current,
      buyer,
      buyerName: buyer?.contactPerson || buyer?.companyName || '',
      buyerCompany: buyer?.companyName || '',
    }));
  };

  const clearBuyer = () => {
    setForm((current) => ({
      ...current,
      buyer: null,
      buyerName: '',
      buyerCompany: '',
    }));
  };

  const openBuyerModal = (buyer = null) => {
    setBuyerModalInitialData(buyer);
    setBuyerModalOpen(true);
  };

  const saveBuyerFromInvoice = async (payload) => {
    const response = buyerModalInitialData?.id
      ? await api.updateBuyer(buyerModalInitialData.id, payload)
      : await api.createBuyer(payload);
    const savedBuyer = response?.data ?? null;
    buyersResource.setData(await api.listBuyers());
    if (savedBuyer) {
      setForm((current) => ({
        ...current,
        buyer: savedBuyer,
        buyerName: savedBuyer.contactPerson || savedBuyer.companyName || '',
        buyerCompany: savedBuyer.companyName || '',
      }));
    }
    return savedBuyer;
  };

  const saveInvoiceTerm = async (payload) => {
    const created = await api.createInvoiceTerm(payload);
    const latestTerms = await api.listInvoiceTerms();
    invoiceTermsResource.setData(latestTerms);
    if (created?.id) selectTerm(created.id);
    return created;
  };

  const removeSelectedTerm = async () => {
    const termId = selectedTermId || form.termsId;
    if (!termId) return;
    await api.deleteInvoiceTerm(termId);
    const latestTerms = await api.listInvoiceTerms();
    invoiceTermsResource.setData(latestTerms);
    setSelectedTermId('');
    updateField('termsId', '');
  };

  const uploadSignatureImage = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setSignatureUploadError('Please upload an image file.');
      return;
    }
    setSignatureUploadError('');
    const dataUrl = await readFileAsDataUrl(file);
    setSignaturePreviewDataUrl(dataUrl);
    const created = await api.createSignatureImage({
      name: file.name.replace(/\.[^.]+$/, '') || 'Signature',
      mimeType: file.type,
      dataUrl,
    });
    const latestImages = await api.listSignatureImages();
    signatureImagesResource.setData(latestImages);
    if (created?.id) selectSignatureImage(created.id);
  };

  const openNewTermModal = () => {
    setTermModalOpen(true);
  };

  const openItemModal = (targetIndex = null) => {
    setItemModalTargetIndex(targetIndex);
    setItemModalInitialData(null);
    setItemModalOpen(true);
  };

  const saveItemFromInvoice = async (payload) => {
    const response = itemModalInitialData?.id
      ? await api.updateItem(itemModalInitialData.id, payload)
      : await api.createItem(payload);
    const savedItem = response?.data ?? null;
    itemsResource.setData(await api.listItems());
    if (savedItem && itemModalTargetIndex !== null) {
      setForm((current) => ({
        ...current,
        items: current.items.map((item, index) =>
          index === itemModalTargetIndex
            ? {
              ...item,
              itemId: String(savedItem.id || ''),
              itemName: savedItem.name || item.itemName,
              isService: String(savedItem.itemType || '').toLowerCase().startsWith('service'),
              description: savedItem.description || item.description,
              hsnSac: savedItem.hsnSac || item.hsnSac,
              unit: savedItem.unit || item.unit,
              price: savedItem.salePrice ?? item.price,
            }
            : item,
        ),
      }));
    }
    return savedItem;
  };

  const openSupplierModal = () => {
    setSupplierModalOpen(true);
  };

  const handleSupplierSaved = async (updatedProfile) => {
    supplierResource.setData(updatedProfile || (await api.companyProfile()));
  };

  const validateInvoice = () => {
    const issues = {};
    if (!form.invoicePrefix.trim()) issues.invoicePrefix = 'Invoice prefix is required.';
    if (!DOCUMENT_TYPES.some((type) => type.value === form.documentType)) issues.documentType = 'Document type is required.';
    if (!form.invoiceDate) issues.invoiceDate = 'Invoice date is required.';
    if (!form.buyer?.id) issues.buyer = 'Please select a buyer.';
    if (!form.supplyType) issues.supplyType = 'Supply type is required.';
    if (!form.placeOfSupply) issues.placeOfSupply = 'Place of supply is required.';
    if (!supplierProfile?.gstin || !GSTIN_PATTERN.test(normalizeUpper(supplierProfile.gstin))) issues.sellerGstin = 'Supplier GSTIN must be a valid 15-character GSTIN.';
    if (!String(supplierProfile?.companyName || '').trim()) issues.sellerName = 'Supplier legal name is required.';
    if (!String(supplierProfile?.address || '').trim()) issues.sellerAddress = 'Supplier address is required.';
    if (!String(supplierProfile?.city || '').trim()) issues.sellerCity = 'Supplier location/city is required.';
    if (!PIN_PATTERN.test(String(supplierProfile?.pincode || '').trim())) issues.sellerPin = 'Supplier pincode must be 6 digits.';
    if (!deriveStateCodeFromProfile(supplierProfile)) issues.sellerState = 'Supplier state code is required.';
    if (form.buyer) {
      if (!BUYER_GSTIN_PATTERN.test(normalizeUpper(form.buyer.gstin))) issues.buyerGstin = 'Buyer GSTIN must be valid, or URP for exports.';
      if (!String(form.buyer.companyName || '').trim()) issues.buyerName = 'Buyer legal name is required.';
      if (!String(form.buyer.address || '').trim()) issues.buyerAddress = 'Buyer address is required.';
      if (!String(form.buyer.city || '').trim()) issues.buyerCity = 'Buyer location/city is required.';
      if (!deriveStateCodeFromProfile(form.buyer)) issues.buyerState = 'Buyer state code is required.';
    }
    if (!form.items.length) issues.items = 'Add at least one item.';
    form.items.forEach((item, index) => {
      if (!item.itemName.trim()) issues[`item-${index}-name`] = 'Item name is required.';
      if (!HSN_PATTERN.test(String(item.hsnSac || '').trim())) issues[`item-${index}-hsn`] = 'HSN/SAC must be 4, 6, or 8 digits.';
      if (Number(item.quantity) <= 0) issues[`item-${index}-qty`] = 'Quantity must be greater than zero.';
      if (Number(item.price) < 0) issues[`item-${index}-price`] = 'Price cannot be negative.';
      if (Number(item.discount) < 0) issues[`item-${index}-discount`] = 'Discount cannot be negative.';
      if (Number(item.taxRate) < 0) issues[`item-${index}-tax`] = 'Tax rate cannot be negative.';
      const computed = calculateLineItem(item);
      if (Number(item.price) <= 0) issues[`item-${index}-unit-price`] = 'Unit price is required.';
      if (computed.taxableValue < 0) issues[`item-${index}-assamt`] = 'Assessable amount is required.';
      if (computed.totalAmount <= 0) issues[`item-${index}-total`] = 'Total item value is required.';
    });
    return issues;
  };

  const bankDetailsFields = [
    { key: 'accountHolderName', label: 'Account Holder Name', placeholder: 'Azhagar MBKA' },
    { key: 'bankName', label: 'Bank Name', placeholder: 'Bank name' },
    { key: 'accountNumber', label: 'Account Number', placeholder: 'Account number' },
    { key: 'ifscCode', label: 'IFSC Code', placeholder: 'IFSC0000000' },
    { key: 'upiId', label: 'UPI ID', placeholder: 'name@bank' },
    { key: 'branchName', label: 'Branch Name', placeholder: 'Branch' },
    { key: 'swiftCode', label: 'Swift Code', placeholder: 'Optional' },
    { key: 'ibanNumber', label: 'IBAN Number', placeholder: 'Optional' },
  ];

  const bankDetailsEditor = (compact = false) => (
    <div className={compact ? 'space-y-3 rounded-xl border border-border bg-surface-container-lowest p-4' : 'space-y-4'}>
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={selectedBankDetailsId || form.bankDetailsId || ''}
          onChange={(event) => selectBankDetails(event.target.value)}
          className="min-w-0 flex-1 rounded-lg border border-surface-container bg-white px-4 py-2.5 text-sm shadow-sm outline-none focus:ring-1 focus:ring-primary"
        >
          <option value="">Select pre-added bank details</option>
          {bankDetailsOptions.map((bank) => (
            <option key={bank.id} value={bank.id}>
              {bank.label || bank.bankName || bank.accountHolderName}
            </option>
          ))}
        </select>
        <button type="button" onClick={clearBankDetails} className="rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-600">
          Clear
        </button>
        <button type="button" onClick={saveBankDetails} disabled={bankSaving} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700">
          {bankSaving ? 'Saving...' : selectedBankDetails ? 'Update Bank' : 'Add Bank'}
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Label</span>
          <input value={form.bankDetails?.label || ''} onChange={(event) => updateBankField('label', event.target.value)} className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" placeholder="Primary bank" />
        </label>
        {bankDetailsFields.map((field) => (
          <label key={field.key} className="block space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">{field.label}</span>
            <input value={form.bankDetails?.[field.key] || ''} onChange={(event) => updateBankField(field.key, event.target.value)} className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" placeholder={field.placeholder} />
          </label>
        ))}
        <label className="block space-y-2 sm:col-span-2 lg:col-span-4">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Additional Details</span>
          <textarea value={form.bankDetails?.additionalDetails || ''} onChange={(event) => updateBankField('additionalDetails', event.target.value)} rows={compact ? 2 : 3} className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" placeholder="Add routing notes, intermediary bank, or payment instructions." />
        </label>
      </div>
      {bankSaveMessage ? <p className={`text-xs font-semibold ${bankSaveMessage.includes('saved') ? 'text-green-700' : 'text-red-600'}`}>{bankSaveMessage}</p> : null}
    </div>
  );

  const renderAccordionSection = (key, title, description, content) => {
    const isOpen = openOptionalSections[key];
    return (
      <section className="rounded-xl bg-surface-container-low p-1">
        <div className="rounded-lg bg-white shadow-sm">
          <button
            type="button"
            onClick={() => toggleOptionalSection(key)}
            className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
          >
            <div>
              <h2 className="text-base font-bold text-primary">{title}</h2>
              <p className="text-sm text-gray-500">{description}</p>
            </div>
            <span className="material-symbols-outlined text-primary">{isOpen ? 'expand_less' : 'expand_more'}</span>
          </button>
          {isOpen ? <div className="border-t border-border px-5 py-5">{content}</div> : null}
        </div>
      </section>
    );
  };

  const invoiceSummaryBlock = (
    <div className="space-y-4 rounded-xl border border-border bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-primary">Invoice Summary</h2>
          <p className="text-sm text-gray-500">Review the final taxable value, GST, charges, discount, and grand total.</p>
        </div>
        <div className="rounded-full bg-primary-container px-3 py-1 text-xs font-bold text-primary">
          Rounded: {formatCurrency(Math.round(totals.totalAmount))}
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl bg-surface-container-lowest p-4">
          <div className="text-xs font-bold uppercase tracking-wide text-gray-500">Taxable Amount</div>
          <div className="mt-2 text-xl font-black text-primary">{formatCurrency(totals.subtotal)}</div>
        </div>
        <div className="rounded-xl bg-surface-container-lowest p-4">
          <div className="text-xs font-bold uppercase tracking-wide text-gray-500">GST Amount</div>
          <div className="mt-2 text-xl font-black text-primary">{formatCurrency(totals.taxAmount)}</div>
        </div>
        <div className="rounded-xl bg-surface-container-lowest p-4">
          <div className="text-xs font-bold uppercase tracking-wide text-gray-500">Other Charges</div>
          <div className="mt-2 text-xl font-black text-primary">{formatCurrency(totals.otherChargesAmount)}</div>
        </div>
        <div className="rounded-xl bg-surface-container-lowest p-4">
          <div className="text-xs font-bold uppercase tracking-wide text-gray-500">Invoice Total</div>
          <div className="mt-2 text-xl font-black text-primary">{formatCurrency(totals.totalAmount)}</div>
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-border bg-surface-container-lowest p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-primary">Additional Charges</h3>
          <button type="button" onClick={addOtherCharge} className="rounded-lg border border-border bg-white px-3 py-2 text-sm font-semibold text-primary hover:bg-gray-50">
            Add Other Charge
          </button>
        </div>
        {form.otherCharges.length ? (
          <div className="space-y-3">
            {form.otherCharges.map((charge, index) => (
              <div key={`${charge.name}-${index}`} className="grid gap-3 md:grid-cols-[1.4fr_1fr_auto]">
                <label className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Charge Name</span>
                  <input
                    list="other-charge-names"
                    value={charge.name}
                    onChange={(event) => updateOtherCharge(index, 'name', event.target.value)}
                    className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15"
                    placeholder="Delivery charge"
                  />
                </label>
                <label className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Amount</span>
                  <input
                    type="number"
                    min="0"
                    value={charge.amount}
                    onChange={(event) => updateOtherCharge(index, 'amount', event.target.value)}
                    className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15"
                    placeholder="0.00"
                  />
                </label>
                <div className="flex items-end">
                  <button type="button" onClick={() => removeOtherCharge(index)} className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-white px-4 py-3 text-sm text-gray-500">
            Add charges like service, freight, delivery, labour, or insurance when needed.
          </div>
        )}
      </div>

      <div className="grid gap-4 rounded-xl border border-border bg-surface-container-lowest p-4 md:grid-cols-[1fr_1fr_auto]">
        <label className="space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Discount Type</span>
          <select
            value={form.invoiceDiscount.type}
            onChange={(event) => updateInvoiceDiscount('type', event.target.value)}
            className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15"
          >
            <option value="amount">Discount by Amount</option>
            <option value="percentage">Discount by Percentage</option>
          </select>
        </label>
        <label className="space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
            {form.invoiceDiscount.type === 'percentage' ? 'Discount Percentage' : 'Discount Amount'}
          </span>
          <input
            type="number"
            min="0"
            max={form.invoiceDiscount.type === 'percentage' ? '100' : undefined}
            value={form.invoiceDiscount.value}
            onChange={(event) => updateInvoiceDiscount('value', event.target.value)}
            className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15"
            placeholder={form.invoiceDiscount.type === 'percentage' ? '10' : '0.00'}
          />
        </label>
        <div className="flex items-end">
          <div className="w-full rounded-xl bg-white px-4 py-3 text-sm">
            <div className="text-xs font-bold uppercase tracking-wide text-gray-500">Applied Discount</div>
            <div className="mt-1 text-lg font-black text-primary">{formatCurrency(totals.invoiceDiscountAmount)}</div>
          </div>
        </div>
      </div>
    </div>
  );

  const buyerDetailsCard = (
    <div className="rounded-2xl border border-border bg-surface-container-lowest p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-500">Selected Buyer</div>
          <h3 className="mt-1 text-lg font-bold text-primary">{selectedBuyer?.companyName || 'No buyer selected'}</h3>
          <p className="mt-1 text-sm text-gray-500">{selectedBuyer?.contactPerson || 'Choose a customer to prefill invoice details.'}</p>
        </div>
        {selectedBuyer ? (
          <span className="rounded-full border border-green-200 bg-green-50 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-green-700">
            Selected
          </span>
        ) : null}
      </div>

      {selectedBuyer ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-white p-3">
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">GSTIN</div>
            <div className="mt-1 font-mono text-sm font-semibold text-primary">{selectedBuyer.gstin || '-'}</div>
          </div>
          <div className="rounded-xl bg-white p-3">
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">Mobile</div>
            <div className="mt-1 text-sm font-semibold text-primary">{selectedBuyer.mobileNo || selectedBuyer.phone || '-'}</div>
          </div>
          <div className="rounded-xl bg-white p-3">
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">Address</div>
            <div className="mt-1 text-sm text-primary">{selectedBuyer.address || '-'}</div>
          </div>
          <div className="rounded-xl bg-white p-3">
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">City / State</div>
            <div className="mt-1 text-sm text-primary">{[selectedBuyer.city, selectedBuyer.state].filter(Boolean).join(', ') || '-'}</div>
          </div>
          <div className="rounded-xl bg-white p-3">
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">PIN / State Code</div>
            <div className="mt-1 font-mono text-sm font-semibold text-primary">{[selectedBuyer.pincode, deriveStateCodeFromProfile(selectedBuyer)].filter(Boolean).join(' / ') || '-'}</div>
          </div>
          <div className="rounded-xl bg-white p-3">
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">Place of Supply</div>
            <div className="mt-1 text-sm font-semibold text-primary">{form.placeOfSupply || 'Select below'}</div>
          </div>
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={() => openBuyerModal()} className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-bold text-primary shadow-sm transition-colors hover:bg-gray-50">
          Create New Buyer
        </button>
        {selectedBuyer ? (
          <button type="button" onClick={() => openBuyerModal(selectedBuyer)} className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-bold text-primary shadow-sm transition-colors hover:bg-gray-50">
            Edit Buyer
          </button>
        ) : null}
        {selectedBuyer ? (
          <>
            <button type="button" onClick={clearBuyer} className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-bold text-red-700">
              Remove
            </button>
            <span className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white">
              Selected
            </span>
          </>
        ) : null}
      </div>
    </div>
  );

  const fillFromCatalog = (index, itemName) => {
    const selected = catalog.find((item) => item.name === itemName);
    if (!selected) {
      setForm((current) => ({
        ...current,
        items: current.items.map((item, itemIndex) =>
          itemIndex === index
            ? { ...item, itemId: '', itemName }
            : item,
        ),
      }));
      return;
    }
    setForm((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) =>
        itemIndex === index
          ? {
            ...item,
            itemId: String(selected.id),
            itemName: selected.name,
            isService: String(selected.itemType || '').toLowerCase().startsWith('service'),
            description: selected.description || '',
            hsnSac: selected.hsnSac || '',
            unit: selected.unit || 'PCS',
            price: selected.salePrice || 0,
          }
          : item,
      ),
    }));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    const issues = validateInvoice();
    if (Object.keys(issues).length) {
      setError(`Please fix these required e-invoice fields before saving: ${Object.values(issues).join(' ')}`);
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...buildInvoicePayload(form, transportMode, { isEditMode: Boolean(editId) }),
      };
      if (editId) {
        await api.updateInvoice(editId, payload);
      } else {
        await api.createInvoice(payload);
      }
      navigate('/invoices');
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : 'Failed to save invoice');
    } finally {
      setSaving(false);
    }
  };

  if (invoiceResource.error) {
    return (
      <div className="py-6">
        <EmptyState title="Invoice draft could not be loaded" description={invoiceResource.error} />
      </div>
    );
  }

  return (
    <>
      <form className="invoice-form space-y-6 py-4 lg:py-6 pb-24 lg:pb-6" onSubmit={handleSave}>
        <PageHeader
          breadcrumb={editId ? 'Invoices / Edit Draft' : 'Invoices / New Draft'}
          title={editId ? 'Edit Invoice' : 'Create New Invoice'}
          description="Build an invoice with live data from buyers and items."
          actions={
            <>
              <button type="button" onClick={() => navigate('/invoices')} className="rounded-xl border border-border bg-white px-4 py-3 text-sm font-semibold text-primary shadow-sm transition-colors hover:bg-gray-50">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white shadow-lg shadow-black/10 transition-transform hover:scale-[1.01] disabled:opacity-70">
                {saving ? 'Saving...' : editId ? 'Update Invoice' : 'Save Invoice'}
              </button>
            </>
          }
        />

        {error ? <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div> : null}

        <div className="hidden lg:block space-y-6">
          <section className="rounded-2xl bg-gradient-to-br from-primary/5 to-transparent border border-primary/10 p-8">
            <div className="space-y-8">
              {/* Invoice Type Selector */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-2xl">description</span>
                  <h3 className="text-lg font-bold text-primary">Invoice Type</h3>
                </div>
                <div className="flex flex-wrap gap-3">
                  {[
                    { value: 'tax', label: 'Tax Invoice', icon: 'receipt' },
                    { value: 'bill', label: 'Bill of Supply', icon: 'inventory_2' },
                    { value: 'export', label: 'Export Invoice', icon: 'flight_takeoff' },
                  ].map((option) => (
                    <label key={option.value} className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 px-4 py-3 transition-all ${
                      invoiceType === option.value
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-gray-200 bg-white text-gray-600 hover:border-primary/50'
                    }`}>
                      <input
                        type="radio"
                        name="invoice_type"
                        checked={invoiceType === option.value}
                        onChange={() => setInvoiceType(option.value)}
                        className="text-primary focus:ring-primary"
                      />
                      <span className="material-symbols-outlined text-lg">{option.icon}</span>
                      <span className="font-semibold">{option.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Invoice Details Grid */}
              <div className="grid grid-cols-12 gap-6">
                <div className="col-span-3">
                  <label className="space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-gray-600">Prefix</span>
                      <span className="material-symbols-outlined text-sm text-gray-400">tag</span>
                    </div>
                    <select value={form.invoicePrefix} onChange={(event) => updateField('invoicePrefix', event.target.value)} className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold shadow-sm outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20">
                      <option value="">Select prefix</option>
                      {prefixes.map((entry) => (
                        <option key={entry.id} value={entry.prefix}>
                          {entry.prefix}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="col-span-1 flex items-end">
                  <button
                    type="button"
                    onClick={() => setPrefixModalOpen(true)}
                    className="flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white shadow-md transition-all hover:shadow-lg hover:scale-105"
                    title="Create new invoice prefix"
                  >
                    <span className="material-symbols-outlined text-lg">add_circle</span>
                  </button>
                </div>

                <div className="col-span-4">
                  <label className="space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-gray-600">Invoice No. & Date</span>
                      <span className="material-symbols-outlined text-sm text-gray-400">event</span>
                    </div>
                    <div className="flex gap-3">
                      <div className="flex-1 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 font-mono text-sm font-bold text-primary">
                        {previewInvoiceNumber}
                      </div>
                      <input
                        type="date"
                        value={form.invoiceDate}
                        onChange={(event) => updateField('invoiceDate', event.target.value)}
                        className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold shadow-sm outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                  </label>
                </div>

                <div className="col-span-3">
                  <label className="space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-gray-600">Document Type</span>
                      <span className="rounded-full bg-red-50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-red-600">Required</span>
                    </div>
                    <select
                      value={form.documentType}
                      onChange={(event) => updateField('documentType', event.target.value)}
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold shadow-sm outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20"
                    >
                      {DOCUMENT_TYPES.map((type) => (
                        <option key={type.value} value={type.value}>
                          {type.value} - {type.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-12 gap-6">
            <section className="col-span-12 rounded-xl bg-surface-container-low p-1 lg:col-span-6">
              <div className="h-full rounded-lg bg-white p-6 shadow-sm">
                <div className="mb-6 flex items-start justify-between">
                  <h2 className="text-lg font-bold tracking-tight text-primary">Supplier Details</h2>
                  <button type="button" onClick={openSupplierModal} className="flex items-center gap-1.5 text-xs font-bold text-primary hover:underline">
                     EDIT
                  </button>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-container text-primary">
                      {canPreviewImage(supplierProfile?.logo) ? (
                        <img src={supplierProfile.logo} alt="Supplier logo" className="h-12 w-12 rounded-xl object-cover" />
                      ) : (
                        <span className="material-symbols-outlined text-3xl">account_balance</span>
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold text-primary">{supplierProfile?.companyName || 'Supplier Company'}</h3>
                      <p className="text-xs text-gray-500">{[supplierProfile?.city, supplierProfile?.state].filter(Boolean).join(', ') || 'Supplier profile not configured'}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="space-y-3">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-tighter text-gray-500">Address</p>
                        <p className="leading-snug text-primary">{supplierProfile?.address || 'Add your supplier address in the edit modal.'}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-tighter text-gray-500">Contact</p>
                        <p className="text-primary">{supplierProfile?.phone || '-'}</p>
                        <p className="text-primary">{supplierProfile?.email || '-'}</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-tighter text-gray-500">GSTIN</p>
                        <p className="font-mono font-semibold text-primary">{supplierProfile?.gstin || '-'}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-tighter text-gray-500">PIN / State Code</p>
                        <p className="font-mono font-semibold text-primary">{[supplierProfile?.pincode, deriveStateCodeFromProfile(supplierProfile)].filter(Boolean).join(' / ') || '-'}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-tighter text-gray-500">PAN</p>
                        <p className="font-mono font-semibold text-primary">{supplierProfile?.pan || '-'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section className="col-span-12 rounded-xl bg-surface-container-low p-1 lg:col-span-6">
              <div className="h-full rounded-lg bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-start justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-primary">Invoice Buyer</h2>
                    <p className="text-sm text-gray-500">Choose the customer for this invoice and review the billing details before saving.</p>
                  </div>
                  <button type="button" onClick={() => openBuyerModal()} className="rounded-full bg-tertiary-container px-4 py-2 text-sm font-bold text-white shadow-sm transition-transform hover:scale-[1.01]">
                    Add Buyer
                  </button>
                </div>
                <div className="space-y-4">
                  <select value={form.buyer?.id || ''} onChange={(event) => onSelectBuyer(event.target.value)} className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm shadow-sm outline-none focus:ring-1 focus:ring-primary">
                    <option value="">Select the invoice buyer</option>
                    {buyers.map((buyer) => (
                      <option key={buyer.id} value={buyer.id}>
                        {buyer.companyName}
                      </option>
                    ))}
                  </select>
                  {buyerDetailsCard}
                </div>
              </div>
            </section>

            <section className="col-span-12 rounded-xl bg-surface-container-low p-1">
              <LineItemsTable
                items={form.items}
                onAddItem={addLineItem}
                onRemoveItem={removeLineItem}
                onUpdateItem={updateLineItem}
                onFillItem={fillFromCatalog}
                onOpenItemModal={openItemModal}
                calculateLineItem={calculateLineItem}
                formatCurrency={formatCurrency}
              />
            </section>
            <section className="col-span-12">
              {invoiceSummaryBlock}
            </section>

            <section className="col-span-12">
              <div className="rounded-xl bg-surface-container-low p-1">
                <div className="rounded-lg bg-white p-5 shadow-sm">
                  <div className="mb-5">
                    <h2 className="text-base font-bold text-primary">Supply Details</h2>
                    <p className="text-sm text-gray-500">Set the GST supply type, place of supply, and supply date for this invoice.</p>
                  </div>
                  <div className="space-y-5">
                    <div className="space-y-3">
                      <label className="text-xs font-bold uppercase text-gray-500">Supply Type</label>
                      <div className="flex flex-wrap gap-2">
                        {SUPPLY_TYPES.map((type) => (
                          <button
                            key={type}
                            type="button"
                            onClick={() => updateField('supplyType', type)}
                            className={`rounded-full border px-4 py-1.5 text-[11px] font-bold tracking-wide transition-all ${form.supplyType === type ? 'border-primary bg-primary text-white' : 'border-border bg-white text-primary hover:bg-gray-50'}`}
                          >
                            {type}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
                      <label className="space-y-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Place of Supply</span>
                        <select value={form.placeOfSupply} onChange={(event) => updateField('placeOfSupply', event.target.value)} className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15">
                          <option value="">Select the state of supply</option>
                          {E_INVOICE_STATE_OPTIONS.map((state) => (
                            <option key={state} value={state}>{state}</option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Date of Supply</span>
                        <input value={form.supplyDate} onChange={(event) => updateField('supplyDate', event.target.value)} className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" type="date" />
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section className="col-span-12">
              {renderAccordionSection(
                'transport',
                'Transport',
                'Add LR number, vehicle details, and approximate travel distance when transport details are required.',
                <div className="space-y-6">
                  <div className="space-y-3">
                    <label className="text-xs font-bold uppercase text-gray-500">Transport Mode</label>
                    <div className="flex flex-wrap gap-3">
                      {[
                        { key: 'road', label: 'Road', icon: 'local_shipping' },
                        { key: 'rail', label: 'Rail', icon: 'train' },
                        { key: 'air', label: 'Air', icon: 'flight' },
                        { key: 'sea', label: 'Sea', icon: 'directions_boat' },
                        { key: 'na', label: 'Not Applicable', icon: 'do_not_disturb_on' },
                      ].map((option) => (
                        <button
                          key={option.key}
                          type="button"
                          onClick={() => setTransportMode(option.key)}
                          className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-all ${desktopChipClass(transportMode === option.key)}`}
                        >
                          <span className="material-symbols-outlined text-lg">{option.icon}</span>
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    <label className="space-y-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">LR Number</span>
                      <input value={form.lrNumber} onChange={(event) => updateField('lrNumber', event.target.value)} className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" placeholder="Enter the lorry receipt number" type="text" />
                    </label>
                    <label className="space-y-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">LR Date</span>
                      <input value={form.lrDate} onChange={(event) => updateField('lrDate', event.target.value)} className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" type="date" />
                    </label>
                    <label className="space-y-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Vehicle Number</span>
                      <input value={form.vehicleNumber} onChange={(event) => updateField('vehicleNumber', event.target.value.toUpperCase())} className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm uppercase outline-none focus:ring-2 focus:ring-primary/15" placeholder="TN01AB1234" type="text" />
                    </label>
                    <label className="space-y-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Approximate Distance (KM)</span>
                      <input value={form.approxDistanceKm} onChange={(event) => updateField('approxDistanceKm', event.target.value)} className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" placeholder="Enter the travel distance in kilometres" type="number" min="0" />
                    </label>
                  </div>
                </div>,
              )}
            </section>

            <section className="col-span-12">
              {renderAccordionSection(
                'compliance',
                'Other Compliance Details',
                'Capture purchase order, challan, e-way bill, and internal reference details when applicable.',
                <div className="space-y-5">
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    <label className="space-y-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Purchase Order Number</span>
                      <input value={form.poNumber} onChange={(event) => updateField('poNumber', event.target.value)} className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" placeholder="Enter the customer purchase order number" type="text" />
                    </label>
                    <label className="space-y-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Purchase Order Date</span>
                      <input value={form.poDate} onChange={(event) => updateField('poDate', event.target.value)} className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" type="date" />
                    </label>
                    <label className="space-y-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Due Date</span>
                      <input value={form.dueDate} onChange={(event) => updateField('dueDate', event.target.value)} className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" type="date" />
                    </label>
                    <label className="space-y-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Delivery Challan Number</span>
                      <input value={form.challanNo} onChange={(event) => updateField('challanNo', event.target.value)} className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" placeholder="Enter the challan number" type="text" />
                    </label>
                    <label className="space-y-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">E-Way Bill Number</span>
                      <input value={form.eWaybillNo} onChange={(event) => updateField('eWaybillNo', event.target.value)} className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" placeholder="Enter the e-way bill number" type="text" />
                    </label>
                    <label className="space-y-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Sales Person</span>
                      <input value={form.salesPerson} onChange={(event) => updateField('salesPerson', event.target.value)} className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" placeholder="Enter the sales person or account manager name" type="text" />
                    </label>
                  </div>

                  <label className="flex items-center gap-3 rounded-xl border border-border bg-surface-container-lowest px-4 py-3">
                    <input checked={form.reverseCharge || false} onChange={(event) => updateField('reverseCharge', event.target.checked)} className="h-5 w-5 rounded border-border text-primary focus:ring-primary" id="rev-charge" type="checkbox" />
                    <span className="text-sm font-semibold text-primary">Reverse charge is applicable to this invoice</span>
                  </label>

                  <label className="block space-y-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Invoice Notes</span>
                    <textarea value={form.notes} onChange={(event) => updateField('notes', event.target.value)} rows={4} className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/15" placeholder="Add customer-facing notes, payment instructions, or delivery remarks." />
                  </label>
                </div>,
              )}
            </section>

            <section className="col-span-12">
              {renderAccordionSection(
                'bank',
                'Bank / Payment Details',
                'Attach payment account details, UPI information, and bank instructions only when needed.',
                <div className="flex flex-col gap-8 md:flex-row">
                  <div className="flex-shrink-0">
                    <div className="flex h-40 w-40 flex-col items-center justify-center rounded-xl border border-surface-container-high bg-white p-3 shadow-sm">
                      <div className="flex h-full w-full items-center justify-center rounded bg-gray-100">
                        <span className="material-symbols-outlined text-5xl text-gray-300">qr_code_2</span>
                      </div>
                      <p className="mt-3 text-[10px] font-bold uppercase tracking-tighter text-primary">Scan to Pay (UPI)</p>
                    </div>
                  </div>
                  <div className="flex-1" data-bank-select="desktop">
                    {bankDetailsEditor(false)}
                  </div>
                </div>,
              )}
            </section>

            <section className="col-span-12 bg-surface-container-low p-6 rounded-xl">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-bold text-on-surface tracking-tight flex items-center gap-2">
                  <span className="material-symbols-outlined">description</span> TERMS AND CONDITIONS
                </h2>
                <div className="flex gap-2">
                  <button type="button" onClick={removeSelectedTerm} className="px-4 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-bold flex items-center gap-1 hover:bg-red-100 transition-colors">
                    <span className="material-symbols-outlined text-sm">close</span> Remove
                  </button>
                  <button type="button" onClick={() => termsSelectRef.current?.focus()} className="px-4 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold flex items-center gap-1 hover:bg-indigo-100 transition-colors">
                    <span className="material-symbols-outlined text-sm">list</span> Select Terms and Conditions
                  </button>
                  <button type="button" onClick={openNewTermModal} className="px-4 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 hover:bg-slate-50 transition-colors">
                    <span className="material-symbols-outlined text-sm">add</span> Add New Terms and Conditions
                  </button>
                </div>
              </div>
              <div className="space-y-3">
                <select
                  ref={termsSelectRef}
                  value={selectedTermId || form.termsId || ''}
                  onChange={(event) => selectTerm(event.target.value)}
                  className="w-full bg-surface-container-lowest border border-surface-container rounded-lg py-2.5 px-4 text-sm focus:ring-1 focus:ring-primary shadow-sm"
                >
                  <option value="">Select Terms and Conditions</option>
                  {invoiceTerms.map((term) => (
                    <option key={term.id} value={term.id}>
                      {term.title}
                    </option>
                  ))}
                </select>
                <textarea
                  readOnly
                  value={selectedTerm?.markup || ''}
                  className="w-full mt-4 bg-surface-container-lowest border border-dashed border-outline-variant/30 rounded-lg p-4 text-xs focus:ring-1 focus:ring-primary h-24 resize-none"
                  placeholder="Select a terms record to preview it here."
                />
              </div>
            </section>

            <section className="col-span-12 bg-surface-container-low p-6 rounded-xl">
              <div className="flex justify-between items-center border-b border-outline-variant/10 pb-4 mb-6">
                <h2 className="text-lg font-bold text-on-surface tracking-tight flex items-center gap-2">
                  <span className="material-symbols-outlined">verified_user</span> SIGNATURE AND STAMP
                </h2>
                <button
                  type="button"
                  onClick={() => setSignatureEnabled((value) => !value)}
                  className="w-10 h-5 bg-primary/20 rounded-full relative cursor-pointer"
                  aria-label="Toggle signature section"
                >
                  <div className={`absolute top-0.5 ${signatureEnabled ? 'right-0.5' : 'left-0.5'} w-4 h-4 bg-primary rounded-full transition-all`} />
                </button>
              </div>
              <div className="flex flex-col items-center text-center space-y-4 py-6">
                <p className="text-sm text-on-surface-variant italic">
                  Certified that the particular given above are true and correct,
                  <br />
                  For, Precision Ledger Tech Corp
                </p>
                <div
                  className="w-72 h-40 bg-surface-container-lowest rounded-xl border-2 border-dashed border-outline-variant/30 flex flex-col items-center justify-center cursor-pointer hover:border-primary/50 transition-colors group relative overflow-hidden"
                  onClick={() => signatureInputRef.current?.click()}
                >
                  {canPreviewImage(selectedSignatureImage?.dataUrl || signaturePreviewDataUrl) ? (
                    <img src={selectedSignatureImage?.dataUrl || signaturePreviewDataUrl} alt={selectedSignatureImage?.name || 'Signature preview'} className="h-full w-full object-contain p-3" />
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-4xl text-outline-variant group-hover:text-primary transition-colors">draw</span>
                      <p className="text-xs font-bold text-outline-variant mt-3 group-hover:text-primary uppercase tracking-wider">Digital Signature</p>
                    </>
                  )}
                  <div className="absolute bottom-3 flex gap-4">
                    <button type="button" onClick={clearSignatureSelection} className="flex items-center gap-1 text-[10px] font-bold text-primary">
                      <span className="material-symbols-outlined text-sm">refresh</span> Clear
                    </button>
                    <button type="button" onClick={() => signatureInputRef.current?.click()} className="flex items-center gap-1 text-[10px] font-bold text-primary">
                      <span className="material-symbols-outlined text-sm">check</span> Save
                    </button>
                  </div>
                </div>
                <input
                  ref={signatureInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(event) => uploadSignatureImage(event.target.files?.[0])}
                  className="hidden"
                />
                {signatureUploadError ? <p className="text-xs font-medium text-red-600">{signatureUploadError}</p> : null}
                <div className="w-full max-w-md space-y-3">
                  <select
                    value={selectedSignatureImageId || form.signatureImageId || ''}
                    onChange={(event) => selectSignatureImage(event.target.value)}
                    className="w-full bg-surface-container-lowest border border-surface-container rounded-lg py-2.5 px-4 text-sm focus:ring-1 focus:ring-primary shadow-sm"
                  >
                    <option value="">Select from uploaded images</option>
                    {signatureImages.map((image) => (
                      <option key={image.id} value={image.id}>
                        {image.name}
                      </option>
                    ))}
                  </select>
                  <div className="pt-2">
                    <p className="text-sm font-bold text-on-surface">{selectedSignatureImage?.name || 'Authorized Signatory'}</p>
                    <p className="text-[10px] text-on-surface-variant uppercase mt-1 font-semibold">Seal &amp; Stamp required</p>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-white px-6 py-4 shadow-sm">
            <div>
              <div className="text-sm font-semibold text-gray-500">Draft total</div>
              <div className="text-3xl font-black tracking-tight text-primary">{formatCurrency(totals.totalAmount)}</div>
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={() => navigate('/invoices')} className="rounded-xl border border-border bg-white px-5 py-3 text-sm font-bold text-primary">
                Back to Invoices
              </button>
              <button type="submit" disabled={saving} className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white shadow-lg shadow-black/10 disabled:opacity-70">
                {saving ? 'Saving...' : editId ? 'Update Invoice' : 'Save Invoice'}
              </button>
            </div>
          </div>
        </div>

        <div className="block lg:hidden space-y-6">
          <section className="rounded-2xl border border-border bg-white p-4 shadow-sm">
            <div className="space-y-3">
              <label className="block space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Invoice Prefix</span>
                <select value={form.invoicePrefix} onChange={(event) => updateField('invoicePrefix', event.target.value)} className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none">
                  <option value="">Select prefix</option>
                  {prefixes.map((entry) => (
                    <option key={entry.id} value={entry.prefix}>
                      {entry.prefix}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <label className="block space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Add Prefix</span>
                  <input value={prefixInput} onChange={(event) => setPrefixInput(event.target.value)} placeholder="INV-2026" className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none" />
                </label>
                <div className="flex items-end">
                  <button type="button" onClick={handleAddPrefix} className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm font-semibold text-primary hover:bg-gray-50">
                    Add Prefix
                  </button>
                </div>
              </div>
              <label className="block space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Invoice No.</span>
                <input value={previewInvoiceNumber} readOnly className="w-full rounded-xl border border-border bg-gray-100 px-4 py-3 text-sm font-mono outline-none" />
              </label>
              <label className="block space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Document Type</span>
                <select value={form.documentType} onChange={(event) => updateField('documentType', event.target.value)} className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none">
                  {DOCUMENT_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.value} - {type.label}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Date</span>
                  <input type="date" value={form.invoiceDate} onChange={(event) => updateField('invoiceDate', event.target.value)} className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none" />
                </label>
                <label className="block space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Due</span>
                  <input type="date" value={form.dueDate} onChange={(event) => updateField('dueDate', event.target.value)} className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none" />
                </label>
              </div>
            </div>
          </section>

          {renderAccordionSection(
            'supplier',
            'Supplier Details',
            'Review your GSTIN and dispatch details before generating IRN.',
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-primary-container text-primary">
                    {canPreviewImage(supplierProfile?.logo) ? (
                      <img src={supplierProfile.logo} alt="Supplier logo" className="h-full w-full object-cover" />
                    ) : (
                      <span className="material-symbols-outlined text-3xl">account_balance</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-black text-primary">{supplierProfile?.companyName || 'Supplier Company'}</h3>
                    <p className="truncate text-xs font-semibold text-gray-500">{[supplierProfile?.city, supplierProfile?.state].filter(Boolean).join(', ') || 'Configure your supplier profile'}</p>
                  </div>
                </div>
                <button type="button" onClick={openSupplierModal} className="rounded-full border border-border bg-white px-3 py-1.5 text-[11px] font-bold text-primary shadow-sm">
                  Edit
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-border bg-surface-container-lowest p-4">
                  <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-500">GSTIN</div>
                  <div className="mt-2 font-mono text-sm font-black text-primary">{supplierProfile?.gstin || '-'}</div>
                </div>
                <div className="rounded-2xl border border-border bg-surface-container-lowest p-4">
                  <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-500">Phone</div>
                  <div className="mt-2 text-sm font-bold text-primary">{supplierProfile?.phone || supplierProfile?.mobile || '-'}</div>
                </div>
                <div className="rounded-2xl border border-border bg-surface-container-lowest p-4 sm:col-span-2">
                  <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-500">Address</div>
                  <div className="mt-2 text-sm font-semibold text-primary">{supplierProfile?.address || 'Add your supplier address in the edit modal.'}</div>
                </div>
                <div className="rounded-2xl border border-border bg-surface-container-lowest p-4">
                  <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-500">PIN Code</div>
                  <div className="mt-2 font-mono text-sm font-black text-primary">{supplierProfile?.pincode || '-'}</div>
                </div>
                <div className="rounded-2xl border border-border bg-surface-container-lowest p-4">
                  <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-500">State Code</div>
                  <div className="mt-2 font-mono text-sm font-black text-primary">{deriveStateCodeFromProfile(supplierProfile) || '-'}</div>
                </div>
              </div>
            </div>,
          )}

          {renderAccordionSection(
            'supply',
            'Supply Details',
            'Set the GST supply type, place of supply, and supply date for this invoice.',
            <div className="space-y-5">
              <div className="space-y-3">
                <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Supply Type</div>
                <div className="flex flex-wrap gap-2">
                  {SUPPLY_TYPES.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => updateField('supplyType', type)}
                      className={`rounded-full border px-4 py-2 text-sm font-bold transition-all ${form.supplyType === type ? 'border-primary bg-primary text-white shadow-sm' : 'border-border bg-white text-primary'}`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Place of Supply</span>
                  <select value={form.placeOfSupply} onChange={(event) => updateField('placeOfSupply', event.target.value)} className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none">
                    <option value="">Select the state of supply</option>
                    {E_INVOICE_STATE_OPTIONS.map((state) => (
                      <option key={state} value={state}>{state}</option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">Date of Supply</span>
                  <input type="date" value={form.supplyDate} onChange={(event) => updateField('supplyDate', event.target.value)} className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none" />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-border bg-surface-container-lowest p-4">
                  <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-500">Selected Type</div>
                  <div className="mt-2 text-sm font-black text-primary">{form.supplyType || '-'}</div>
                </div>
                <div className="rounded-2xl border border-border bg-surface-container-lowest p-4">
                  <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-500">POS</div>
                  <div className="mt-2 text-sm font-black text-primary">{form.placeOfSupply || '-'}</div>
                </div>
              </div>
            </div>,
          )}

          <section className="rounded-2xl border border-border bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-primary">Invoice Buyer</h2>
              <button type="button" onClick={() => navigate('/buyers')} className="rounded-full bg-tertiary-container px-3 py-2 text-xs font-bold text-white">
                Add Buyer
              </button>
            </div>
            <div className="mt-4 space-y-4">
              <select value={form.buyer?.id || ''} onChange={(event) => onSelectBuyer(event.target.value)} className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none">
                <option value="">Select the invoice buyer</option>
                {buyers.map((buyer) => (
                  <option key={buyer.id} value={buyer.id}>
                    {buyer.companyName}
                  </option>
                ))}
              </select>
              {buyerDetailsCard}
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-primary">Invoice Type</h2>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={() => setInvoiceType('tax')} className={`rounded-full border px-4 py-2 text-sm font-semibold ${invoiceType === 'tax' ? 'border-primary bg-primary text-white' : 'border-border bg-white text-primary'}`}>
                Tax
              </button>
              <button type="button" onClick={() => setInvoiceType('bill')} className={`rounded-full border px-4 py-2 text-sm font-semibold ${invoiceType === 'bill' ? 'border-primary bg-primary text-white' : 'border-border bg-white text-primary'}`}>
                Bill
              </button>
              <button type="button" onClick={() => setInvoiceType('export')} className={`rounded-full border px-4 py-2 text-sm font-semibold ${invoiceType === 'export' ? 'border-primary bg-primary text-white' : 'border-border bg-white text-primary'}`}>
                Export
              </button>
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-primary">Line Items</h2>
              <div className="flex gap-2">
                <button type="button" onClick={() => openItemModal()} className="rounded-full border border-border bg-white px-3 py-2 text-xs font-bold text-primary shadow-sm">
                  Add New Item
                </button>
                <button type="button" onClick={addLineItem} className="rounded-full border border-border bg-gray-50 px-3 py-2 text-xs font-bold text-primary">
                  Add Item
                </button>
              </div>
            </div>
            <div className="mt-4 space-y-4">
              {form.items.map((item, index) => {
                const computed = calculateLineItem(item);
                return (
                  <div key={index} className="rounded-2xl border border-border bg-surface-container-low p-4">
                    <div className="grid grid-cols-1 gap-3">
                      <label className="space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Item Name</span>
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 rounded-xl border border-border bg-white px-3 py-3 shadow-sm">
                            <span className="material-symbols-outlined text-gray-400">inventory_2</span>
                            <input list="catalog-items" value={item.itemName} onChange={(event) => fillFromCatalog(index, event.target.value)} className="min-w-0 flex-1 border-none bg-transparent text-sm outline-none" placeholder="Search or select item" />
                          </div>
                          <button type="button" onClick={() => openItemModal(index)} className="rounded-xl border border-border bg-surface-container-lowest px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-primary shadow-sm">
                            Add New Item
                          </button>
                        </div>
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        <label className="space-y-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Supply Type</span>
                          <select value={item.isService ? 'Y' : 'N'} onChange={(event) => updateItem(index, 'isService', event.target.value === 'Y')} className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none">
                            <option value="N">Goods</option>
                            <option value="Y">Service</option>
                          </select>
                        </label>
                        <label className="space-y-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">HSN/SAC</span>
                          <input list="hsn-sac-codes" value={item.hsnSac} onChange={(event) => updateItem(index, 'hsnSac', event.target.value)} className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none" placeholder="Search HSN / SAC" />
                        </label>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <label className="space-y-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Qty</span>
                          <input type="number" value={item.quantity} onChange={(event) => updateItem(index, 'quantity', event.target.value)} className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none" />
                        </label>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <label className="space-y-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Unit</span>
                          <input list="einvoice-units" value={item.unit} onChange={(event) => updateItem(index, 'unit', event.target.value.toUpperCase())} className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none" />
                        </label>
                        <label className="space-y-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Price</span>
                          <input type="number" value={item.price} onChange={(event) => updateItem(index, 'price', event.target.value)} className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none" />
                        </label>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <label className="space-y-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Tax %</span>
                          <select value={item.taxRate} onChange={(event) => updateItem(index, 'taxRate', event.target.value)} className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none">
                            <option value={18}>18% GST</option>
                            <option value={12}>12% GST</option>
                            <option value={5}>5% GST</option>
                          </select>
                        </label>
                        <label className="space-y-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Discount</span>
                          <input type="number" value={item.discount} onChange={(event) => updateItem(index, 'discount', event.target.value)} className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none" />
                        </label>
                      </div>
                      <div className="flex items-center justify-between rounded-xl bg-white px-4 py-3 text-sm">
                        <span className="text-gray-500">Gross</span>
                        <span className="font-semibold text-primary">{formatCurrency(Number(item.quantity || 0) * Number(item.price || 0))}</span>
                      </div>
                      <div className="flex items-center justify-between rounded-xl bg-white px-4 py-3 text-sm">
                        <span className="text-gray-500">Taxable</span>
                        <span className="font-semibold text-primary">{formatCurrency(computed.taxableValue)}</span>
                      </div>
                      <div className="flex items-center justify-between rounded-xl bg-white px-4 py-3 text-sm">
                        <span className="text-gray-500">Total</span>
                        <span className="font-bold text-primary">{formatCurrency(computed.totalAmount)}</span>
                      </div>
                      <button type="button" onClick={() => removeLineItem(index)} className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-bold text-red-700">
                        Remove Item
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {invoiceSummaryBlock}

          {renderAccordionSection(
            'transport',
            'Transport',
            'Add LR number, vehicle details, distance, and supply information when transport details are required.',
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: 'road', label: 'Road' },
                  { key: 'rail', label: 'Rail' },
                  { key: 'air', label: 'Air' },
                  { key: 'sea', label: 'Sea' },
                  { key: 'na', label: 'N/A' },
                ].map((option) => (
                  <button key={option.key} type="button" onClick={() => setTransportMode(option.key)} className={`rounded-xl border px-3 py-2 text-sm font-semibold ${transportMode === option.key ? 'border-primary bg-primary text-white' : 'border-border bg-white text-primary'}`}>
                    {option.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">LR Number</span>
                  <input value={form.lrNumber} onChange={(event) => updateField('lrNumber', event.target.value)} className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none" placeholder="Enter the lorry receipt number" />
                </label>
                <label className="block space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">LR Date</span>
                  <input type="date" value={form.lrDate} onChange={(event) => updateField('lrDate', event.target.value)} className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none" />
                </label>
                <label className="block space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Vehicle Number</span>
                  <input value={form.vehicleNumber} onChange={(event) => updateField('vehicleNumber', event.target.value.toUpperCase())} className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm uppercase outline-none" placeholder="TN01AB1234" />
                </label>
                <label className="block space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Approximate Distance (KM)</span>
                  <input type="number" min="0" value={form.approxDistanceKm} onChange={(event) => updateField('approxDistanceKm', event.target.value)} className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none" placeholder="Enter the travel distance in kilometres" />
                </label>
              </div>
            </div>,
          )}

          {renderAccordionSection(
            'compliance',
            'Other Compliance Details',
            'Capture purchase order, challan, e-way bill, and internal reference details when applicable.',
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Purchase Order Number</span>
                  <input value={form.poNumber} onChange={(event) => updateField('poNumber', event.target.value)} placeholder="Enter the customer purchase order number" className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none" />
                </label>
                <label className="block space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Purchase Order Date</span>
                  <input type="date" value={form.poDate} onChange={(event) => updateField('poDate', event.target.value)} className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none" />
                </label>
                <label className="block space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Delivery Challan Number</span>
                  <input value={form.challanNo} onChange={(event) => updateField('challanNo', event.target.value)} placeholder="Enter the challan number" className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none" />
                </label>
                <label className="block space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">E-Way Bill Number</span>
                  <input value={form.eWaybillNo} onChange={(event) => updateField('eWaybillNo', event.target.value)} placeholder="Enter the e-way bill number" className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none" />
                </label>
                <label className="block space-y-2 sm:col-span-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Sales Person</span>
                  <input value={form.salesPerson} onChange={(event) => updateField('salesPerson', event.target.value)} placeholder="Enter the sales person or account manager name" className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none" />
                </label>
              </div>
              <label className="block space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Reverse Charge</span>
                <div className="flex items-center gap-3 rounded-xl border border-border bg-gray-50 px-4 py-3">
                  <input checked={form.reverseCharge || false} onChange={(event) => updateField('reverseCharge', event.target.checked)} className="h-5 w-5 rounded border-border text-primary focus:ring-primary" type="checkbox" />
                  <span className="text-sm font-semibold text-primary">Reverse charge is applicable to this invoice</span>
                </div>
              </label>
              <label className="block space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Invoice Notes</span>
                <textarea value={form.notes} onChange={(event) => updateField('notes', event.target.value)} rows={4} className="w-full rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none" placeholder="Add customer-facing notes, payment instructions, or delivery remarks." />
              </label>
            </div>,
          )}

          {renderAccordionSection(
            'bank',
            'Bank / Payment Details',
            'Attach payment account details, UPI information, and bank instructions only when needed.',
            <div className="space-y-4">
              {bankDetailsEditor(true)}
            </div>,
          )}

          {renderAccordionSection(
            'terms',
            'Terms and Signature',
            'Attach Terms & Conditions and the authorized signature/stamp when needed.',
            <div className="space-y-4">
              <div className="space-y-3 rounded-xl border border-border bg-surface-container-lowest p-4">
                <div className="flex gap-3 items-start text-xs text-on-surface-variant bg-white p-3 rounded-lg border border-surface-container">
                  <span className="font-bold">1.</span>
                  <p>
                    {selectedTerm
                      ? selectedTerm.markup.split('\n').filter(Boolean)[0] || selectedTerm.title
                      : 'Select an existing Terms and Conditions entry from the dropdown below.'}
                  </p>
                </div>
                <div className="flex gap-3 items-start text-xs text-on-surface-variant bg-white p-3 rounded-lg border border-surface-container">
                  <span className="font-bold">2.</span>
                  <p>
                    {selectedTerm
                      ? selectedTerm.markup.split('\n').filter(Boolean)[1] || 'Use the markup field below to add a new terms entry.'
                      : 'Create a new Terms and Conditions entry using the markup field below.'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={removeSelectedTerm} className="rounded-lg bg-red-50 px-4 py-1.5 text-xs font-bold flex items-center gap-1 text-red-600">
                    <span className="material-symbols-outlined text-sm">close</span> Remove
                  </button>
                  <button type="button" onClick={() => termsSelectRef.current?.focus()} className="rounded-lg bg-indigo-50 px-4 py-1.5 text-xs font-bold flex items-center gap-1 text-indigo-700">
                    <span className="material-symbols-outlined text-sm">list</span> Select Terms and Conditions
                  </button>
                  <button type="button" onClick={openNewTermModal} className="rounded-lg bg-white border border-slate-200 px-4 py-1.5 text-xs font-bold flex items-center gap-1 text-slate-700">
                    <span className="material-symbols-outlined text-sm">add</span> Add New Terms and Conditions
                  </button>
                </div>
                <select
                  value={selectedTermId || form.termsId || ''}
                  onChange={(event) => selectTerm(event.target.value)}
                  className="w-full bg-surface-container-lowest border border-surface-container rounded-lg py-2.5 px-4 text-sm focus:ring-1 focus:ring-primary shadow-sm"
                >
                  <option value="">Select Terms and Conditions</option>
                  {invoiceTerms.map((term) => (
                    <option key={term.id} value={term.id}>
                      {term.title}
                    </option>
                  ))}
                </select>
                <textarea
                  readOnly
                  value={selectedTerm?.markup || ''}
                  className="w-full mt-2 bg-white border border-dashed border-outline-variant/30 rounded-lg p-4 text-xs focus:ring-1 focus:ring-primary h-24 resize-none"
                  placeholder="Select a terms record to preview it here."
                />
              </div>

              <div className="bg-surface-container-low p-6 rounded-xl">
                <div className="flex justify-between items-center border-b border-outline-variant/10 pb-4 mb-6">
                  <h2 className="text-lg font-bold text-on-surface tracking-tight flex items-center gap-2">
                    <span className="material-symbols-outlined">verified_user</span> SIGNATURE AND STAMP
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSignatureEnabled((value) => !value)}
                    className="w-10 h-5 bg-primary/20 rounded-full relative cursor-pointer"
                    aria-label="Toggle signature section"
                  >
                    <div className={`absolute top-0.5 ${signatureEnabled ? 'right-0.5' : 'left-0.5'} w-4 h-4 bg-primary rounded-full transition-all`} />
                  </button>
                </div>
                <div className="flex flex-col items-center text-center space-y-4 py-6">
                  <p className="text-sm text-on-surface-variant italic">
                    Certified that the particular given above are true and correct,
                    <br />
                    For, Precision Ledger Tech Corp
                  </p>
                  <div
                    className="w-72 h-40 bg-surface-container-lowest rounded-xl border-2 border-dashed border-outline-variant/30 flex flex-col items-center justify-center cursor-pointer hover:border-primary/50 transition-colors group relative overflow-hidden"
                    onClick={() => signatureInputRef.current?.click()}
                  >
                    {canPreviewImage(selectedSignatureImage?.dataUrl || signaturePreviewDataUrl) ? (
                      <img src={selectedSignatureImage?.dataUrl || signaturePreviewDataUrl} alt={selectedSignatureImage?.name || 'Signature preview'} className="h-full w-full object-contain p-3" />
                    ) : (
                      <>
                        <span className="material-symbols-outlined text-4xl text-outline-variant group-hover:text-primary transition-colors">draw</span>
                        <p className="text-xs font-bold text-outline-variant mt-3 group-hover:text-primary uppercase tracking-wider">Digital Signature</p>
                      </>
                    )}
                    <div className="absolute bottom-3 flex gap-4">
                      <button type="button" onClick={clearSignatureSelection} className="flex items-center gap-1 text-[10px] font-bold text-primary">
                        <span className="material-symbols-outlined text-sm">refresh</span> Clear
                      </button>
                      <button type="button" onClick={() => signatureInputRef.current?.click()} className="flex items-center gap-1 text-[10px] font-bold text-primary">
                        <span className="material-symbols-outlined text-sm">check</span> Save
                      </button>
                    </div>
                  </div>
                  <input
                    ref={signatureInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(event) => uploadSignatureImage(event.target.files?.[0])}
                    className="hidden"
                  />
                  {signatureUploadError ? <p className="text-xs font-medium text-red-600">{signatureUploadError}</p> : null}
                  <div className="w-full max-w-md space-y-3">
                    <select
                      value={selectedSignatureImageId || form.signatureImageId || ''}
                      onChange={(event) => selectSignatureImage(event.target.value)}
                      className="w-full bg-surface-container-lowest border border-surface-container rounded-lg py-2.5 px-4 text-sm focus:ring-1 focus:ring-primary shadow-sm"
                    >
                      <option value="">Select from uploaded images</option>
                      {signatureImages.map((image) => (
                        <option key={image.id} value={image.id}>
                          {image.name}
                        </option>
                      ))}
                    </select>
                    <div className="pt-2">
                      <p className="text-sm font-bold text-on-surface">{selectedSignatureImage?.name || 'Authorized Signatory'}</p>
                      <p className="text-[10px] text-on-surface-variant uppercase mt-1 font-semibold">Seal &amp; Stamp required</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <button type="submit" disabled={saving} className="flex-1 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white">
              {saving ? 'Saving...' : 'Save Invoice'}
            </button>
            <button type="button" onClick={() => navigate('/invoices')} className="rounded-xl border border-border bg-white px-5 py-3 text-sm font-bold text-primary">
              Cancel
            </button>
          </div>
        </div>

        <datalist id="catalog-items">
          {catalog.map((item) => (
            <option key={item.id} value={item.name} />
          ))}
        </datalist>
        <datalist id="hsn-sac-codes">
          {hsnSacCodes.map((entry) => (
            <option
              key={entry.id}
              value={entry.code}
              label={`${entry.code} - ${entry.description}`}
            />
          ))}
        </datalist>
        <datalist id="einvoice-units">
          {E_INVOICE_UNIT_OPTIONS.map((unit) => (
            <option key={unit.code} value={unit.code} label={`${unit.code} - ${unit.label}`} />
          ))}
        </datalist>
        <datalist id="other-charge-names">
          {OTHER_CHARGE_NAMES.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
      </form>
      <AddPartyModal
        isOpen={buyerModalOpen}
        initialData={buyerModalInitialData}
        onClose={() => {
          setBuyerModalOpen(false);
          setBuyerModalInitialData(null);
        }}
        onSave={saveBuyerFromInvoice}
      />
      <AddItemModal
        isOpen={itemModalOpen}
        initialData={itemModalInitialData}
        onClose={() => {
          setItemModalOpen(false);
          setItemModalInitialData(null);
          setItemModalTargetIndex(null);
        }}
        onSave={saveItemFromInvoice}
      />
      <SupplierDetailsModal
        isOpen={supplierModalOpen}
        onClose={() => setSupplierModalOpen(false)}
        onSaved={handleSupplierSaved}
      />
      <TermsConditionModal
        isOpen={termModalOpen}
        initialData={null}
        onClose={() => setTermModalOpen(false)}
        onSave={saveInvoiceTerm}
      />
      <AddPrefixModal
        isOpen={prefixModalOpen}
        onClose={() => setPrefixModalOpen(false)}
        onSave={async (data) => {
          await api.createInvoicePrefix({ prefix: data.prefix });
          const latestPrefixes = await api.listInvoicePrefixes();
          prefixesResource.setData(latestPrefixes);
          setForm((current) => ({
            ...current,
            invoicePrefix: data.prefix.toUpperCase(),
            invoiceNumber: `${data.prefix.toUpperCase()}-0001`
          }));
        }}
      />
    </>
  );
}
