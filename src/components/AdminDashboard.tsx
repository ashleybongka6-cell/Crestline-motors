import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  Car,
  CheckCircle2,
  ClipboardList,
  Database,
  FileText,
  ImagePlus,
  LayoutDashboard,
  Lock,
  LogOut,
  MessageSquareText,
  PackageCheck,
  Percent,
  Plus,
  Settings,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { ADMIN_BOOTSTRAP_EMAIL, auth, googleProvider } from '../firebase';
import {
  assignShippingCodeInFirestore,
  createDiscountInFirestore,
  createVehicleInFirestore,
  deleteDiscountInFirestore,
  deleteMediaAssetInFirestore,
  deleteVehicleInFirestore,
  fetchAllAdminData,
  saveContentToFirestore,
  saveMediaAssetToFirestore,
  saveSettingsToFirestore,
  seedFirestoreCatalog,
  updateDiscountInFirestore,
  updateEnquiryInFirestore,
  updateOrderInFirestore,
  updateVehicleInFirestore,
  verifyAdminAccess,
  type AdminSnapshotData,
} from '../services/firestoreService';
import type {
  AuditLogEntry,
  Customer,
  Discount,
  Enquiry,
  Order,
  OrderStatus,
  PaymentStatus,
  UploadedMediaAsset,
  Vehicle,
  VehicleAvailability,
  VehicleBodyStyle,
  VehicleCondition,
  VehicleImage,
  VehiclePublicationStatus,
  VisitorStats,
  WebsiteContent,
  WebsiteSettings,
} from '../types';
import {
  buildWhatsAppUrl,
  compressImageFile,
  formatDateTime,
  formatMileage,
  formatUSD,
  getPrimaryImage,
} from '../utils/format';

type AdminTab =
  | 'dashboard'
  | 'vehicles'
  | 'add_vehicle'
  | 'orders'
  | 'shipping'
  | 'customers'
  | 'enquiries'
  | 'discounts'
  | 'media'
  | 'content'
  | 'settings'
  | 'reports';

type AdminStatePayload = AdminSnapshotData;

interface AdminDashboardProps {
  onPublicDataChanged: () => void;
  onExitAdmin: () => void;
}

export function AdminDashboard({ onPublicDataChanged, onExitAdmin }: AdminDashboardProps) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isAdminVerified, setIsAdminVerified] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [seedingBusy, setSeedingBusy] = useState(false);

  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [state, setState] = useState<AdminStatePayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Vehicle Create / Edit State
  const [editingVehicleId, setEditingVehicleId] = useState<string | null>(null);
  const [vForm, setVForm] = useState({
    make: '',
    model: '',
    year: new Date().getFullYear(),
    trim: '',
    mileage: 0,
    condition: 'Fairly Used' as VehicleCondition,
    bodyStyle: 'SUV' as VehicleBodyStyle,
    fuelType: 'Gasoline',
    transmission: 'Automatic',
    drivetrain: 'AWD',
    exteriorColor: '',
    interiorColor: '',
    doors: 4,
    seats: 5,
    vin: '',
    price: 25000,
    availability: 'Available' as VehicleAvailability,
    publicationStatus: 'Published' as VehiclePublicationStatus,
    featured: false,
    isSample: false,
    description: '',
    warrantyInfo: '',
    vehicleHistoryInfo: '',
    inspectionInfo: '',
    images: [] as VehicleImage[],
  });

  // Upload Page State
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadTargetVehicleId, setUploadTargetVehicleId] = useState<string>('');

  // Order / Shipping Filters & Inputs
  const [orderSearch, setOrderSearch] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [shippingCodeDrafts, setShippingCodeDrafts] = useState<Record<string, string>>({});

  // Discount Form
  const [dForm, setDForm] = useState({
    code: '',
    title: '',
    description: '',
    type: 'fixed' as 'fixed' | 'percentage',
    value: 500,
    maxDiscountAmount: 500,
    eligibility: 'All Customers' as 'All Customers' | 'First-Time Buyers',
    combinable: false,
    expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  });

  // Content & Settings Drafts
  const [settingsDraft, setSettingsDraft] = useState<WebsiteSettings | null>(null);
  const [contentDraft, setContentDraft] = useState<WebsiteContent | null>(null);

  const notify = (type: 'ok' | 'err', text: string) => {
    setBannerMsg({ type, text });
    setTimeout(() => setBannerMsg(null), 5000);
  };

  const fetchAdminState = useCallback(async (seedIfEmpty = false) => {
    setLoading(true);
    try {
      if (seedIfEmpty) {
        await seedFirestoreCatalog(false);
      }
      const data = await fetchAllAdminData();
      setState(data);
      setSettingsDraft(data.settings);
      setContentDraft(data.content);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Failed to load administrative state from Firestore.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setIsAdminVerified(false);
        setState(null);
        setAuthChecking(false);
        return;
      }
      try {
        const ok = await verifyAdminAccess(user.uid, user.email, user.emailVerified);
        setIsAdminVerified(ok);
        if (!ok) {
          setAuthError(
            `Signed-in account (${user.email || 'Unknown'}) is not an authorized Crestline Cars administrator.`,
          );
          setState(null);
        } else {
          setAuthError('');
          await fetchAdminState(true);
        }
      } catch (err) {
        setIsAdminVerified(false);
        setAuthError(err instanceof Error ? err.message : 'Unable to verify administrator role.');
      } finally {
        setAuthChecking(false);
      }
    });
    return () => unsub();
  }, [fetchAdminState]);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In was cancelled or failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth).catch(() => {});
    setIsAdminVerified(false);
    setState(null);
  };

  const handleSyncSeedCatalog = async () => {
    setSeedingBusy(true);
    try {
      const res = await seedFirestoreCatalog(true);
      await fetchAdminState(false);
      onPublicDataChanged();
      notify('ok', `Synced ${res.vehiclesSeeded} Crestline Cars listings ($2,000–$8,500) into Firestore.`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Unable to sync catalog.');
    } finally {
      setSeedingBusy(false);
    }
  };

  const resetVehicleForm = () => {
    setEditingVehicleId(null);
    setVForm({
      make: '',
      model: '',
      year: new Date().getFullYear(),
      trim: '',
      mileage: 0,
      condition: 'Fairly Used',
      bodyStyle: 'SUV',
      fuelType: 'Gasoline',
      transmission: 'Automatic',
      drivetrain: 'AWD',
      exteriorColor: '',
      interiorColor: '',
      doors: 4,
      seats: 5,
      vin: '',
      price: 6500,
      availability: 'Available',
      publicationStatus: 'Published',
      featured: false,
      isSample: false,
      description: '',
      warrantyInfo: '',
      vehicleHistoryInfo: '',
      inspectionInfo: '',
      images: [],
    });
  };

  const startEditVehicle = (v: Vehicle) => {
    setEditingVehicleId(v.id);
    setVForm({
      make: v.make,
      model: v.model,
      year: v.year,
      trim: v.trim,
      mileage: v.mileage,
      condition: v.condition,
      bodyStyle: v.bodyStyle,
      fuelType: v.fuelType,
      transmission: v.transmission,
      drivetrain: v.drivetrain,
      exteriorColor: v.exteriorColor,
      interiorColor: v.interiorColor,
      doors: v.doors,
      seats: v.seats,
      vin: v.vin,
      price: v.price,
      availability: v.availability,
      publicationStatus: v.publicationStatus,
      featured: v.featured,
      isSample: v.isSample,
      description: v.description,
      warrantyInfo: v.warrantyInfo,
      vehicleHistoryInfo: v.vehicleHistoryInfo,
      inspectionInfo: v.inspectionInfo,
      images: v.images,
    });
    setTab('add_vehicle');
  };

  const handleSaveVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdminVerified) return;
    try {
      if (editingVehicleId) {
        await updateVehicleInFirestore(editingVehicleId, vForm);
        notify('ok', 'Vehicle listing updated.');
      } else {
        await createVehicleInFirestore(vForm);
        notify('ok', 'New vehicle listing created.');
      }
      resetVehicleForm();
      await fetchAdminState(false);
      onPublicDataChanged();
      setTab('vehicles');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Failed to save vehicle.');
    }
  };

  const quickUpdateVehicle = async (
    v: Vehicle,
    patch: Partial<Pick<Vehicle, 'publicationStatus' | 'availability' | 'featured'>>,
  ) => {
    if (!isAdminVerified) return;
    try {
      await updateVehicleInFirestore(v.id, patch);
      notify('ok', `Updated ${v.year} ${v.make} ${v.model}.`);
      await fetchAdminState(false);
      onPublicDataChanged();
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Could not update vehicle.');
    }
  };

  const handleDeleteVehicle = async (v: Vehicle) => {
    if (!isAdminVerified || !state) return;
    try {
      await deleteVehicleInFirestore(v, state.orders);
      notify('ok', `Deleted ${v.year} ${v.make} ${v.model}.`);
      await fetchAdminState(false);
      onPublicDataChanged();
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Could not delete vehicle.');
    }
  };

  const handleImageFilesUpload = async (files: FileList | null) => {
    if (!files || files.length === 0 || !isAdminVerified) return;
    const list = Array.from(files);
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

    for (let i = 0; i < list.length; i++) {
      const file = list[i];
      if (!allowedTypes.includes(file.type)) {
        notify('err', `${file.name}: Unsupported file type. Use JPEG, PNG, or WebP.`);
        continue;
      }
      if (file.size > 10 * 1024 * 1024) {
        notify('err', `${file.name}: Exceeds 10 MB pre-compression limit.`);
        continue;
      }

      try {
        setUploadProgress(Math.round(((i + 0.3) / list.length) * 100));
        const { dataUrl } = await compressImageFile(file, 960, 0.72);
        setUploadProgress(Math.round(((i + 0.7) / list.length) * 100));
        const asset = await saveMediaAssetToFirestore(file.name, dataUrl, 'image/jpeg');

        if (uploadTargetVehicleId && state) {
          const targetVeh = state.vehicles.find((v) => v.id === uploadTargetVehicleId);
          if (targetVeh) {
            const nextImgs: VehicleImage[] = [
              ...targetVeh.images,
              {
                id: asset.id,
                url: asset.url,
                label: file.name.replace(/\.[^.]+$/, ''),
                isPrimary: targetVeh.images.length === 0,
                sortOrder: targetVeh.images.length,
              },
            ];
            await updateVehicleInFirestore(targetVeh.id, { images: nextImgs });
          }
        }
        setUploadProgress(Math.round(((i + 1) / list.length) * 100));
      } catch (err) {
        notify('err', err instanceof Error ? err.message : `Failed uploading ${file.name}`);
      }
    }

    setTimeout(() => setUploadProgress(null), 600);
    await fetchAdminState(false);
    onPublicDataChanged();
    notify('ok', 'Image upload & compression completed.');
  };

  const handleDeleteMedia = async (asset: UploadedMediaAsset) => {
    if (!isAdminVerified) return;
    try {
      await deleteMediaAssetInFirestore(asset);
      await fetchAdminState(false);
      notify('ok', `Deleted ${asset.filename}.`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Unable to delete image.');
    }
  };

  const handleUpdateOrder = async (
    order: Order,
    updates: { orderStatus?: OrderStatus; paymentStatus?: PaymentStatus; adminNotes?: string; note?: string },
  ) => {
    if (!isAdminVerified) return;
    try {
      await updateOrderInFirestore(order, updates);
      await fetchAdminState(false);
      onPublicDataChanged();
      notify('ok', `Order ${order.orderNumber} updated.`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Failed to update order.');
    }
  };

  const handleAssignShippingCode = async (order: Order, markSent: boolean) => {
    if (!isAdminVerified || !state) return;
    try {
      const customCode = (shippingCodeDrafts[order.id] || '').trim();
      await assignShippingCodeInFirestore(order, state.orders, state.settings, customCode, markSent);
      await fetchAdminState(false);
      notify('ok', `Shipping code assigned to ${order.orderNumber}.`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Could not assign shipping code.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdminVerified || !settingsDraft) return;
    try {
      await saveSettingsToFirestore(settingsDraft);
      await fetchAdminState(false);
      onPublicDataChanged();
      notify('ok', 'Website settings saved.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Could not save settings.');
    }
  };

  const handleSaveContent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdminVerified || !contentDraft) return;
    try {
      await saveContentToFirestore(contentDraft);
      await fetchAdminState(false);
      onPublicDataChanged();
      notify('ok', 'Website content updated.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Could not save content.');
    }
  };

  // Auth Gate
  if (authChecking) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 bg-white border border-[#E2E2DF] rounded-xl text-center text-sm text-[#5C6066]">
        Verifying administrator session...
      </div>
    );
  }

  if (!firebaseUser || !isAdminVerified) {
    return (
      <div className="max-w-md mx-auto my-14 px-4">
        <div className="bg-white border border-[#E2E2DF] rounded-xl p-8 space-y-5">
          <div className="flex items-center gap-2.5 text-[#111315]">
            <Lock className="w-5 h-5 text-[#059669]" aria-hidden="true" />
            <h1 className="text-xl font-bold">Administrator Sign In</h1>
          </div>

          <p className="text-xs leading-relaxed text-[#5C6066]">
            Sign in with your authorized Google Administrator account ({ADMIN_BOOTSTRAP_EMAIL}) to manage Crestline Cars Firestore inventory, purchase orders, payment confirmations, and shipping codes.
          </p>

          {authError && (
            <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]">
              {authError}
            </div>
          )}

          <button
            type="button"
            disabled={authBusy}
            onClick={handleGoogleSignIn}
            className="w-full py-2.5 px-4 rounded-lg bg-[#111315] text-white text-sm font-semibold hover:bg-[#23272B] disabled:opacity-50 cursor-pointer"
          >
            {authBusy ? 'Signing in...' : 'Sign In with Google'}
          </button>

          {firebaseUser && !isAdminVerified && (
            <button
              type="button"
              onClick={handleLogout}
              className="w-full py-2 rounded-lg border border-[#E2E2DF] text-xs font-medium text-[#111315] hover:bg-[#F8F8F7] cursor-pointer"
            >
              Sign Out ({firebaseUser.email})
            </button>
          )}

          <button
            type="button"
            onClick={onExitAdmin}
            className="w-full text-xs text-[#5C6066] hover:text-[#111315] cursor-pointer"
          >
            Return to Public Storefront
          </button>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'vehicles', label: 'Vehicle Management', icon: Car },
    { id: 'add_vehicle', label: editingVehicleId ? 'Edit Vehicle' : 'Add Vehicle', icon: Plus },
    { id: 'orders', label: 'Orders', icon: ClipboardList },
    { id: 'shipping', label: 'Shipping Codes', icon: PackageCheck },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'enquiries', label: 'Enquiries', icon: MessageSquareText },
    { id: 'discounts', label: 'Discounts', icon: Percent },
    { id: 'media', label: 'Upload Images', icon: ImagePlus },
    { id: 'content', label: 'Website Content', icon: FileText },
    { id: 'settings', label: 'Website Settings', icon: Settings },
    { id: 'reports', label: 'Reports & Audit', icon: BarChart3 },
  ];

  const vehicles = state?.vehicles || [];
  const orders = state?.orders || [];
  const customers = state?.customers || [];
  const enquiries = state?.enquiries || [];
  const discounts = state?.discounts || [];
  const mediaAssets = state?.mediaAssets || [];
  const auditLogs = state?.auditLogs || [];

  const activeListingsCount = vehicles.filter(
    (v) => v.publicationStatus === 'Published' && v.availability === 'Available',
  ).length;
  const soldVehiclesCount = vehicles.filter((v) => v.availability === 'Sold').length;
  const reservedVehiclesCount = vehicles.filter((v) => v.availability === 'Reserved').length;
  const awaitingPaymentCount = orders.filter(
    (o) => o.paymentStatus === 'Awaiting Payment' || o.paymentStatus === 'Payment Under Review',
  ).length;
  const awaitingShippingCodeCount = orders.filter(
    (o) => o.paymentStatus === 'Payment Confirmed' && !o.shippingCode,
  ).length;
  const confirmedPurchasesCount = orders.filter((o) => o.paymentStatus === 'Payment Confirmed').length;
  const newEnquiriesCount = enquiries.filter((e) => e.status === 'New').length;
  const totalConfirmedRevenue = orders
    .filter((o) => o.paymentStatus === 'Payment Confirmed')
    .reduce((sum, o) => sum + o.totalAmount, 0);

  const filteredOrders = orders.filter((o) => {
    const q = orderSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      o.orderNumber.toLowerCase().includes(q) ||
      o.customerSnapshot.fullName.toLowerCase().includes(q) ||
      o.customerSnapshot.email.toLowerCase().includes(q)
    );
  });

  const selectedOrder = orders.find((o) => o.id === selectedOrderId) || null;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F8F8F7] border-t border-[#E2E2DF]">
      <div className="max-w-[1440px] mx-auto flex flex-col lg:flex-row">
        {/* Sidebar */}
        <aside className="lg:w-64 shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-[#E2E2DF] p-4 flex flex-col justify-between">
          <div>
            <div className="px-2 pb-3 mb-3 border-b border-[#EFEFED] flex items-center justify-between">
              <span className="text-xs font-semibold text-[#5C6066]">Admin Operations</span>
              <button
                type="button"
                onClick={onExitAdmin}
                className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
              >
                Public Site
              </button>
            </div>
            <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id === 'add_vehicle' && tab !== 'add_vehicle') {
                        resetVehicleForm();
                      }
                      setTab(item.id);
                    }}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#111315] text-white'
                        : 'text-[#383B40] hover:bg-[#F8F8F7]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="hidden lg:flex items-center gap-2 px-3 py-2 mt-6 rounded-lg border border-[#E2E2DF] text-xs font-medium text-[#383B40] hover:bg-[#F8F8F7] cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </aside>

        {/* Main Admin Workspace */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 min-w-0">
          {/* Top Breadcrumb + Alert */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs text-[#5C6066]">
                Crestline Cars Admin / {navItems.find((n) => n.id === tab)?.label}
              </div>
              <h1 className="text-xl font-bold text-[#111315]">
                {navItems.find((n) => n.id === tab)?.label}
              </h1>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E2DF] bg-white text-xs font-medium cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>

          {bannerMsg && (
            <div
              className={`p-3.5 rounded-lg border text-xs font-medium ${
                bannerMsg.type === 'ok'
                  ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                  : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
              }`}
            >
              {bannerMsg.text}
            </div>
          )}

          {loading && !state ? (
            <div className="bg-white border border-[#E2E2DF] rounded-xl p-10 text-center text-sm text-[#5C6066]">
              Loading operational data...
            </div>
          ) : (
            <>
              {/* 1. DASHBOARD */}
              {tab === 'dashboard' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4">
                    {[
                      { label: 'Active Listings', val: activeListingsCount },
                      { label: 'Reserved Vehicles', val: reservedVehiclesCount },
                      { label: 'Sold Vehicles', val: soldVehiclesCount },
                      { label: 'Total Orders', val: orders.length },
                      { label: 'Awaiting Payment', val: awaitingPaymentCount },
                      { label: 'Awaiting Ship Code', val: awaitingShippingCodeCount },
                      { label: 'Confirmed Purchases', val: confirmedPurchasesCount },
                      { label: 'New Enquiries', val: newEnquiriesCount },
                      { label: 'Confirmed Revenue', val: formatUSD(totalConfirmedRevenue) },
                    ].map((kpi) => (
                      <div key={kpi.label} className="bg-white border border-[#E2E2DF] rounded-xl p-4">
                        <div className="text-xs text-[#5C6066]">{kpi.label}</div>
                        <div className="mt-1 font-mono text-2xl font-bold text-[#111315] tabular-nums">
                          {kpi.val}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                    <div className="bg-white border border-[#E2E2DF] rounded-xl p-5">
                      <div className="flex items-center justify-between mb-4">
                        <h2 className="text-sm font-semibold text-[#111315]">Recent Purchase Orders</h2>
                        <button
                          type="button"
                          onClick={() => setTab('orders')}
                          className="text-xs text-[#1D4ED8] hover:underline cursor-pointer"
                        >
                          Manage all
                        </button>
                      </div>
                      {orders.length === 0 ? (
                        <p className="text-xs text-[#5C6066] py-4">No purchase orders submitted yet.</p>
                      ) : (
                        <div className="divide-y divide-[#EFEFED]">
                          {orders.slice(0, 5).map((o) => (
                            <div key={o.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                              <div>
                                <div className="font-mono font-semibold text-[#111315]">{o.orderNumber}</div>
                                <div className="text-[#5C6066]">{o.customerSnapshot.fullName}</div>
                              </div>
                              <div className="text-right">
                                <div className="font-mono font-semibold tabular-nums">{formatUSD(o.totalAmount)}</div>
                                <div className="text-[#5C6066]">{o.paymentStatus}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="bg-white border border-[#E2E2DF] rounded-xl p-5">
                      <div className="flex items-center justify-between mb-4">
                        <h2 className="text-sm font-semibold text-[#111315]">Recent Audit Log</h2>
                        <button
                          type="button"
                          onClick={() => setTab('reports')}
                          className="text-xs text-[#1D4ED8] hover:underline cursor-pointer"
                        >
                          Full log
                        </button>
                      </div>
                      <div className="divide-y divide-[#EFEFED]">
                        {auditLogs.slice(0, 6).map((log) => (
                          <div key={log.id} className="py-2.5 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[#111315]">{log.action}</span>
                              <span className="font-mono text-[#71767C] tabular-nums">{formatDateTime(log.timestamp)}</span>
                            </div>
                            <p className="text-[#5C6066] mt-0.5">{log.details}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. VEHICLE MANAGEMENT */}
              {tab === 'vehicles' && (
                <div className="bg-white border border-[#E2E2DF] rounded-xl overflow-hidden">
                  <div className="p-4 border-b border-[#E2E2DF] flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-[#5C6066] tabular-nums">
                      {vehicles.length} total listings in Firestore
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={seedingBusy}
                        onClick={handleSyncSeedCatalog}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E2DF] bg-[#F8F8F7] text-[#111315] text-xs font-medium hover:bg-[#EFEFED] disabled:opacity-50 cursor-pointer"
                      >
                        <Database className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{seedingBusy ? 'Syncing...' : 'Re-seed 100 Cars ($2k–$8.5k)'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          resetVehicleForm();
                          setTab('add_vehicle');
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#059669] text-white text-xs font-semibold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Add Vehicle</span>
                      </button>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[820px] text-left border-collapse">
                      <thead>
                        <tr className="bg-[#F8F8F7] border-b border-[#E2E2DF] text-xs text-[#5C6066]">
                          <th className="p-3.5 font-medium">Vehicle</th>
                          <th className="p-3.5 font-medium">Mileage</th>
                          <th className="p-3.5 font-medium text-right">Price</th>
                          <th className="p-3.5 font-medium">Availability</th>
                          <th className="p-3.5 font-medium">Publication</th>
                          <th className="p-3.5 font-medium text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFEFED] text-xs">
                        {vehicles.map((v) => (
                          <tr key={v.id} className="hover:bg-[#FAFAF9]">
                            <td className="p-3.5">
                              <div className="flex items-center gap-3">
                                <img
                                  src={getPrimaryImage(v)}
                                  alt={v.model}
                                  referrerPolicy="no-referrer"
                                  className="w-14 aspect-[4/3] object-cover rounded bg-[#EFEFED]"
                                />
                                <div>
                                  <div className="font-semibold text-[#111315]">
                                    {v.year} {v.make} {v.model}
                                  </div>
                                  <div className="text-[#5C6066]">
                                    {v.trim} · {v.condition} {v.isSample ? '· Sample' : ''}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="p-3.5 font-mono tabular-nums">{formatMileage(v.mileage)}</td>
                            <td className="p-3.5 font-mono font-semibold text-right tabular-nums">
                              {formatUSD(v.price)}
                            </td>
                            <td className="p-3.5">
                              <select
                                value={v.availability}
                                onChange={(e) =>
                                  quickUpdateVehicle(v, { availability: e.target.value as VehicleAvailability })
                                }
                                className="px-2 py-1 rounded border border-[#E2E2DF] bg-white text-xs"
                              >
                                <option value="Available">Available</option>
                                <option value="Reserved">Reserved</option>
                                <option value="Sold">Sold</option>
                              </select>
                            </td>
                            <td className="p-3.5">
                              <select
                                value={v.publicationStatus}
                                onChange={(e) =>
                                  quickUpdateVehicle(v, {
                                    publicationStatus: e.target.value as VehiclePublicationStatus,
                                  })
                                }
                                className="px-2 py-1 rounded border border-[#E2E2DF] bg-white text-xs"
                              >
                                <option value="Published">Published</option>
                                <option value="Draft">Draft (Unpublished)</option>
                                <option value="Archived">Archived</option>
                              </select>
                            </td>
                            <td className="p-3.5 text-right space-x-2 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => startEditVehicle(v)}
                                className="px-2.5 py-1 rounded border border-[#E2E2DF] hover:bg-[#F8F8F7] cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteVehicle(v)}
                                className="px-2.5 py-1 rounded border border-[#FECACA] text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 3. ADD / EDIT VEHICLE */}
              {tab === 'add_vehicle' && (
                <form onSubmit={handleSaveVehicle} className="bg-white border border-[#E2E2DF] rounded-xl p-6 space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-semibold text-[#111315]">
                      {editingVehicleId ? 'Edit Vehicle Listing' : 'Create New Vehicle Listing'}
                    </h2>
                    {editingVehicleId && (
                      <button
                        type="button"
                        onClick={resetVehicleForm}
                        className="text-xs text-[#1D4ED8] hover:underline cursor-pointer"
                      >
                        Switch to Add New
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                    <div>
                      <label className="block font-medium text-[#5C6066] mb-1">Make *</label>
                      <input
                        type="text"
                        required
                        value={vForm.make}
                        onChange={(e) => setVForm({ ...vForm, make: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#5C6066] mb-1">Model *</label>
                      <input
                        type="text"
                        required
                        value={vForm.model}
                        onChange={(e) => setVForm({ ...vForm, model: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#5C6066] mb-1">Model Year *</label>
                      <input
                        type="number"
                        required
                        value={vForm.year}
                        onChange={(e) => setVForm({ ...vForm, year: Number(e.target.value) })}
                        className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#5C6066] mb-1">Trim / Variant</label>
                      <input
                        type="text"
                        value={vForm.trim}
                        onChange={(e) => setVForm({ ...vForm, trim: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="block font-medium text-[#5C6066] mb-1">Price (USD) *</label>
                      <input
                        type="number"
                        required
                        min={1}
                        value={vForm.price}
                        onChange={(e) => setVForm({ ...vForm, price: Number(e.target.value) })}
                        className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#5C6066] mb-1">Mileage *</label>
                      <input
                        type="number"
                        required
                        min={0}
                        value={vForm.mileage}
                        onChange={(e) => setVForm({ ...vForm, mileage: Number(e.target.value) })}
                        className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#5C6066] mb-1">Condition</label>
                      <select
                        value={vForm.condition}
                        onChange={(e) => setVForm({ ...vForm, condition: e.target.value as VehicleCondition })}
                        className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg bg-white"
                      >
                        <option value="New">New</option>
                        <option value="Fairly Used">Fairly Used</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium text-[#5C6066] mb-1">Body Style</label>
                      <select
                        value={vForm.bodyStyle}
                        onChange={(e) => setVForm({ ...vForm, bodyStyle: e.target.value as VehicleBodyStyle })}
                        className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg bg-white"
                      >
                        <option value="SUV">SUV</option>
                        <option value="Sedan">Sedan</option>
                        <option value="Coupe">Coupe</option>
                        <option value="Wagon">Wagon</option>
                        <option value="Convertible">Convertible</option>
                        <option value="Hatchback">Hatchback</option>
                        <option value="Pickup Truck">Pickup Truck</option>
                        <option value="Luxury Crossover">Luxury Crossover</option>
                        <option value="Hybrid & EV">Hybrid & EV</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-medium text-[#5C6066] mb-1">Engine & Fuel Type</label>
                      <input
                        type="text"
                        value={vForm.fuelType}
                        onChange={(e) => setVForm({ ...vForm, fuelType: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#5C6066] mb-1">Transmission</label>
                      <input
                        type="text"
                        value={vForm.transmission}
                        onChange={(e) => setVForm({ ...vForm, transmission: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#5C6066] mb-1">Drivetrain</label>
                      <input
                        type="text"
                        value={vForm.drivetrain}
                        onChange={(e) => setVForm({ ...vForm, drivetrain: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#5C6066] mb-1">VIN</label>
                      <input
                        type="text"
                        value={vForm.vin}
                        onChange={(e) => setVForm({ ...vForm, vin: e.target.value })}
                        className="w-full px-3 py-2 text-sm font-mono border border-[#E2E2DF] rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="block font-medium text-[#5C6066] mb-1">Exterior Color</label>
                      <input
                        type="text"
                        value={vForm.exteriorColor}
                        onChange={(e) => setVForm({ ...vForm, exteriorColor: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#5C6066] mb-1">Interior Color</label>
                      <input
                        type="text"
                        value={vForm.interiorColor}
                        onChange={(e) => setVForm({ ...vForm, interiorColor: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#5C6066] mb-1">Availability</label>
                      <select
                        value={vForm.availability}
                        onChange={(e) => setVForm({ ...vForm, availability: e.target.value as VehicleAvailability })}
                        className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg bg-white"
                      >
                        <option value="Available">Available</option>
                        <option value="Reserved">Reserved</option>
                        <option value="Sold">Sold</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium text-[#5C6066] mb-1">Publication Status</label>
                      <select
                        value={vForm.publicationStatus}
                        onChange={(e) =>
                          setVForm({ ...vForm, publicationStatus: e.target.value as VehiclePublicationStatus })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg bg-white"
                      >
                        <option value="Published">Published</option>
                        <option value="Draft">Draft (Unpublished)</option>
                        <option value="Archived">Archived</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-6 text-xs">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={vForm.featured}
                        onChange={(e) => setVForm({ ...vForm, featured: e.target.checked })}
                      />
                      <span>Feature on Homepage</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={vForm.isSample}
                        onChange={(e) => setVForm({ ...vForm, isSample: e.target.checked })}
                      />
                      <span>Mark as Sample Listing</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block font-medium text-[#5C6066] mb-1">Description</label>
                      <textarea
                        rows={3}
                        value={vForm.description}
                        onChange={(e) => setVForm({ ...vForm, description: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg"
                      />
                    </div>
                    <div className="space-y-3">
                      <div>
                        <label className="block font-medium text-[#5C6066] mb-1">Inspection Summary</label>
                        <input
                          type="text"
                          value={vForm.inspectionInfo}
                          onChange={(e) => setVForm({ ...vForm, inspectionInfo: e.target.value })}
                          className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-medium text-[#5C6066] mb-1">Warranty Info</label>
                        <input
                          type="text"
                          value={vForm.warrantyInfo}
                          onChange={(e) => setVForm({ ...vForm, warrantyInfo: e.target.value })}
                          className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Attach & Order Images */}
                  <div className="pt-4 border-t border-[#EFEFED] space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-semibold text-[#111315]">
                        Attached Vehicle Images ({vForm.images.length})
                      </h3>
                      <button
                        type="button"
                        onClick={() => setTab('media')}
                        className="text-xs text-[#1D4ED8] hover:underline cursor-pointer"
                      >
                        Upload more images
                      </button>
                    </div>

                    {vForm.images.length > 0 && (
                      <div className="flex flex-wrap gap-3">
                        {vForm.images.map((img, idx) => (
                          <div key={img.id} className="w-32 border border-[#E2E2DF] rounded-lg p-1.5 bg-[#F8F8F7]">
                            <img src={img.url} alt={img.label} className="w-full aspect-[4/3] object-cover rounded" />
                            <div className="mt-1.5 flex items-center justify-between text-[10px]">
                              <button
                                type="button"
                                onClick={() => {
                                  const next = vForm.images.map((im, i) => ({ ...im, isPrimary: i === idx }));
                                  setVForm({ ...vForm, images: next });
                                }}
                                className={`font-semibold cursor-pointer ${
                                  img.isPrimary ? 'text-[#15803D]' : 'text-[#5C6066]'
                                }`}
                              >
                                {img.isPrimary ? 'Primary' : 'Set Primary'}
                              </button>
                              <div className="flex items-center gap-1">
                                {idx > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = [...vForm.images];
                                      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                                      setVForm({
                                        ...vForm,
                                        images: next.map((item, sIdx) => ({ ...item, sortOrder: sIdx })),
                                      });
                                    }}
                                    className="p-0.5 cursor-pointer"
                                  >
                                    <ArrowUp className="w-3 h-3" />
                                  </button>
                                )}
                                {idx < vForm.images.length - 1 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = [...vForm.images];
                                      [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                                      setVForm({
                                        ...vForm,
                                        images: next.map((item, sIdx) => ({ ...item, sortOrder: sIdx })),
                                      });
                                    }}
                                    className="p-0.5 cursor-pointer"
                                  >
                                    <ArrowDown className="w-3 h-3" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setVForm({
                                      ...vForm,
                                      images: vForm.images.filter((_, i) => i !== idx),
                                    })
                                  }
                                  className="p-0.5 text-[#B91C1C] cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="text-xs text-[#5C6066]">
                      Click any image from the Media Library below to attach it:
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {mediaAssets.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            if (vForm.images.some((im) => im.url === m.url)) return;
                            setVForm({
                              ...vForm,
                              images: [
                                ...vForm.images,
                                {
                                  id: m.id,
                                  url: m.url,
                                  label: m.filename,
                                  isPrimary: vForm.images.length === 0,
                                  sortOrder: vForm.images.length,
                                },
                              ],
                            });
                          }}
                          className="w-20 border border-[#E2E2DF] rounded p-1 hover:border-[#1D4ED8] cursor-pointer"
                        >
                          <img src={m.url} alt={m.filename} className="w-full aspect-[4/3] object-cover rounded" />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] cursor-pointer"
                    >
                      {editingVehicleId ? 'Save Changes' : 'Publish Vehicle Listing'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('vehicles')}
                      className="px-4 py-2.5 rounded-lg border border-[#E2E2DF] text-sm font-medium cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {/* 4. ORDERS & MANUAL PAYMENT CONFIRMATION */}
              {tab === 'orders' && (
                <div className="space-y-4">
                  <div className="bg-white border border-[#E2E2DF] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                    <input
                      type="text"
                      placeholder="Search by Order #, customer name, or email..."
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      className="w-full sm:w-80 px-3 py-2 text-xs border border-[#E2E2DF] rounded-lg"
                    />
                    <span className="text-xs text-[#5C6066] tabular-nums">{filteredOrders.length} orders</span>
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                    <div className="xl:col-span-7 bg-white border border-[#E2E2DF] rounded-xl overflow-x-auto">
                      {filteredOrders.length === 0 ? (
                        <div className="p-8 text-center text-xs text-[#5C6066]">No purchase orders found.</div>
                      ) : (
                        <table className="w-full min-w-[580px] text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-[#F8F8F7] border-b border-[#E2E2DF] text-[#5C6066]">
                              <th className="p-3 font-medium">Order #</th>
                              <th className="p-3 font-medium">Customer</th>
                              <th className="p-3 font-medium text-right">Amount</th>
                              <th className="p-3 font-medium">Payment</th>
                              <th className="p-3 font-medium">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EFEFED]">
                            {filteredOrders.map((o) => (
                              <tr
                                key={o.id}
                                onClick={() => setSelectedOrderId(o.id)}
                                className={`cursor-pointer hover:bg-[#FAFAF9] ${
                                  selectedOrderId === o.id ? 'bg-[#EFF6FF]' : ''
                                }`}
                              >
                                <td className="p-3 font-mono font-semibold text-[#111315]">{o.orderNumber}</td>
                                <td className="p-3">
                                  <div className="font-medium text-[#111315]">{o.customerSnapshot.fullName}</div>
                                  <div className="text-[#5C6066]">{o.customerSnapshot.country}</div>
                                </td>
                                <td className="p-3 font-mono font-semibold text-right tabular-nums">
                                  {formatUSD(o.totalAmount)}
                                </td>
                                <td className="p-3">
                                  <span
                                    className={`font-semibold ${
                                      o.paymentStatus === 'Payment Confirmed'
                                        ? 'text-[#15803D]'
                                        : 'text-[#B45309]'
                                    }`}
                                  >
                                    {o.paymentStatus}
                                  </span>
                                </td>
                                <td className="p-3 text-[#383B40]">{o.orderStatus}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>

                    <div className="xl:col-span-5 bg-white border border-[#E2E2DF] rounded-xl p-5">
                      {!selectedOrder ? (
                        <p className="text-xs text-[#5C6066] py-8 text-center">
                          Select an order row to verify payment, update status, or manage shipping codes.
                        </p>
                      ) : (
                        <div className="space-y-4 text-xs">
                          <div className="flex items-start justify-between border-b border-[#EFEFED] pb-3">
                            <div>
                              <div className="font-mono text-base font-bold text-[#111315]">
                                {selectedOrder.orderNumber}
                              </div>
                              <div className="text-[#5C6066]">
                                {selectedOrder.customerSnapshot.fullName} · {selectedOrder.customerSnapshot.phone}
                              </div>
                              <div className="text-[#5C6066]">
                                {selectedOrder.customerSnapshot.email} · {selectedOrder.customerSnapshot.deliveryDestination}
                              </div>
                            </div>
                            <a
                              href={buildWhatsAppUrl(
                                selectedOrder.customerSnapshot.phone,
                                `Hello ${selectedOrder.customerSnapshot.fullName}, regarding your Crestline Cars Order ${selectedOrder.orderNumber}:`,
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1.5 rounded bg-[#15803D] text-white font-semibold"
                            >
                              WhatsApp Buyer
                            </a>
                          </div>

                          <div>
                            <div className="font-semibold text-[#111315] mb-1">Vehicles Ordered</div>
                            {selectedOrder.items.map((item) => (
                              <div key={item.vehicleId} className="flex justify-between py-1">
                                <span>{item.year} {item.make} {item.model}</span>
                                <span className="font-mono tabular-nums">{formatUSD(item.finalPrice)}</span>
                              </div>
                            ))}
                            <div className="flex justify-between pt-2 border-t border-[#EFEFED] font-bold text-[#111315]">
                              <span>Total Due</span>
                              <span className="font-mono tabular-nums">{formatUSD(selectedOrder.totalAmount)}</span>
                            </div>
                          </div>

                          {/* Manual Payment Verification */}
                          <div className="p-3 rounded-lg bg-[#F8F8F7] border border-[#E2E2DF] space-y-2">
                            <div className="font-semibold text-[#111315]">
                              Payment Verification: {selectedOrder.paymentStatus}
                            </div>
                            {selectedOrder.paymentStatus !== 'Payment Confirmed' ? (
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateOrder(selectedOrder, {
                                    paymentStatus: 'Payment Confirmed',
                                    orderStatus: 'Payment confirmed',
                                    note: 'Payment independently verified and confirmed by administrator.',
                                  })
                                }
                                className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#15803D] text-white font-semibold hover:bg-[#166534] cursor-pointer"
                              >
                                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                                <span>Mark Payment Confirmed</span>
                              </button>
                            ) : (
                              <div className="text-[#15803D]">
                                Verified {formatDateTime(selectedOrder.paymentVerifiedAt || '')}
                              </div>
                            )}
                          </div>

                          {/* Order Status Update */}
                          <div>
                            <label className="block font-medium text-[#5C6066] mb-1">Order Status</label>
                            <select
                              value={selectedOrder.orderStatus}
                              onChange={(e) =>
                                handleUpdateOrder(selectedOrder, {
                                  orderStatus: e.target.value as OrderStatus,
                                  note: `Order status changed to ${e.target.value}.`,
                                })
                              }
                              className="w-full px-3 py-2 border border-[#E2E2DF] rounded-lg bg-white text-xs"
                            >
                              {[
                                'Awaiting confirmation',
                                'Awaiting payment',
                                'Payment under review',
                                'Payment confirmed',
                                'Order confirmed',
                                'Shipping code pending',
                                'Shipping code assigned',
                                'Cancelled',
                                'Refund requested',
                                'Refund approved',
                                'Refunded',
                              ].map((st) => (
                                <option key={st} value={st}>{st}</option>
                              ))}
                            </select>
                          </div>

                          {/* Shipping Code Quick Assignment */}
                          <div className="pt-2 border-t border-[#EFEFED] space-y-2">
                            <div className="font-semibold text-[#111315]">
                              Shipping Code: {selectedOrder.shippingCode || 'Not assigned'}
                            </div>
                            {selectedOrder.paymentStatus === 'Payment Confirmed' ? (
                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  placeholder="Auto-generate or type code"
                                  value={shippingCodeDrafts[selectedOrder.id] || ''}
                                  onChange={(e) =>
                                    setShippingCodeDrafts({
                                      ...shippingCodeDrafts,
                                      [selectedOrder.id]: e.target.value,
                                    })
                                  }
                                  className="flex-1 px-2.5 py-1.5 font-mono uppercase border border-[#E2E2DF] rounded-lg"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleAssignShippingCode(selectedOrder, true)}
                                  className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white font-semibold cursor-pointer"
                                >
                                  Assign & Send
                                </button>
                              </div>
                            ) : (
                              <p className="text-[#B45309]">
                                Confirm payment first before assigning a shipping code.
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* 5. SHIPPING CODES MANAGEMENT */}
              {tab === 'shipping' && (
                <div className="bg-white border border-[#E2E2DF] rounded-xl p-6 space-y-4">
                  <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#EFEFED]">
                    <div>
                      <h2 className="text-base font-semibold text-[#111315]">Shipping-Code Management</h2>
                      <p className="text-xs text-[#5C6066] mt-0.5">
                        Shipping codes may only be generated or assigned after payment has been marked <strong>Payment Confirmed</strong>. Customers use their code on {state?.settings.externalShippingName}.
                      </p>
                    </div>
                  </div>

                  {orders.length === 0 ? (
                    <p className="text-xs text-[#5C6066] py-6">No orders available.</p>
                  ) : (
                    <div className="divide-y divide-[#EFEFED]">
                      {orders.map((o) => {
                        const canAssign = o.paymentStatus === 'Payment Confirmed';
                        return (
                          <div key={o.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
                            <div>
                              <div className="font-mono font-bold text-sm text-[#111315]">{o.orderNumber}</div>
                              <div className="text-[#5C6066]">
                                {o.customerSnapshot.fullName} · {o.customerSnapshot.deliveryDestination}
                              </div>
                              <div className="mt-1">
                                Payment:{' '}
                                <span className={canAssign ? 'font-semibold text-[#15803D]' : 'font-semibold text-[#B45309]'}>
                                  {o.paymentStatus}
                                </span>
                                {o.shippingCode && (
                                  <span className="ml-3 font-mono font-semibold text-[#111315]">
                                    Code: {o.shippingCode}
                                  </span>
                                )}
                              </div>
                            </div>

                            {canAssign ? (
                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  placeholder="Leave blank to auto-generate"
                                  value={shippingCodeDrafts[o.id] || ''}
                                  onChange={(e) =>
                                    setShippingCodeDrafts({ ...shippingCodeDrafts, [o.id]: e.target.value })
                                  }
                                  className="px-3 py-2 border border-[#E2E2DF] rounded-lg font-mono uppercase w-56"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleAssignShippingCode(o, true)}
                                  className="px-4 py-2 rounded-lg bg-[#1D4ED8] text-white font-semibold hover:bg-[#1E40AF] cursor-pointer whitespace-nowrap"
                                >
                                  {o.shippingCode ? 'Update Code' : 'Generate / Assign'}
                                </button>
                              </div>
                            ) : (
                              <span className="text-[#71767C] italic">Locked until payment confirmed</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* 6. CUSTOMERS */}
              {tab === 'customers' && (
                <div className="bg-white border border-[#E2E2DF] rounded-xl overflow-x-auto">
                  {customers.length === 0 ? (
                    <p className="p-8 text-center text-xs text-[#5C6066]">No customer records yet.</p>
                  ) : (
                    <table className="w-full min-w-[640px] text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#F8F8F7] border-b border-[#E2E2DF] text-[#5C6066]">
                          <th className="p-3.5 font-medium">Customer</th>
                          <th className="p-3.5 font-medium">Email</th>
                          <th className="p-3.5 font-medium">Phone</th>
                          <th className="p-3.5 font-medium">Location</th>
                          <th className="p-3.5 font-medium text-right">Orders</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFEFED]">
                        {customers.map((c) => {
                          const count = orders.filter(
                            (o) => o.customerSnapshot.email.toLowerCase() === c.email.toLowerCase(),
                          ).length;
                          return (
                            <tr key={c.id}>
                              <td className="p-3.5 font-semibold text-[#111315]">{c.fullName}</td>
                              <td className="p-3.5 text-[#383B40]">{c.email}</td>
                              <td className="p-3.5 font-mono">{c.phone}</td>
                              <td className="p-3.5">{c.city}, {c.country}</td>
                              <td className="p-3.5 text-right font-mono tabular-nums">{count}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {/* 7. ENQUIRIES */}
              {tab === 'enquiries' && (
                <div className="bg-white border border-[#E2E2DF] rounded-xl p-5 space-y-4">
                  <h2 className="text-base font-semibold text-[#111315]">Customer Enquiries & Refund Requests</h2>
                  {enquiries.length === 0 ? (
                    <p className="text-xs text-[#5C6066] py-6">No enquiries received yet.</p>
                  ) : (
                    <div className="divide-y divide-[#EFEFED]">
                      {enquiries.map((enq) => (
                        <div key={enq.id} className="py-4 space-y-2 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="font-semibold text-sm text-[#111315]">{enq.subject}</span>
                              <span className="ml-2 text-[#5C6066]">
                                ({enq.channel} · {formatDateTime(enq.createdAt)})
                              </span>
                            </div>
                            <select
                              value={enq.status}
                              onChange={async (e) => {
                                if (!isAdminVerified) return;
                                await updateEnquiryInFirestore(enq.id, {
                                  status: e.target.value as Enquiry['status'],
                                });
                                await fetchAdminState(false);
                              }}
                              className="px-2.5 py-1 border border-[#E2E2DF] rounded-lg bg-white"
                            >
                              <option value="New">New</option>
                              <option value="In Progress">In Progress</option>
                              <option value="Resolved">Resolved</option>
                            </select>
                          </div>
                          <div className="text-[#5C6066]">
                            From: <strong>{enq.customerName}</strong> ({enq.email} {enq.phone ? `· ${enq.phone}` : ''}) · {enq.country}
                          </div>
                          <p className="p-3 rounded-lg bg-[#F8F8F7] text-[#111315]">{enq.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 8. DISCOUNTS */}
              {tab === 'discounts' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!isAdminVerified) return;
                      try {
                        await createDiscountInFirestore(dForm);
                        setDForm({ ...dForm, code: '', title: '', description: '' });
                        await fetchAdminState(false);
                        onPublicDataChanged();
                        notify('ok', 'Promotional discount created.');
                      } catch (err) {
                        notify('err', err instanceof Error ? err.message : 'Failed to create discount.');
                      }
                    }}
                    className="lg:col-span-5 bg-white border border-[#E2E2DF] rounded-xl p-5 space-y-3 text-xs"
                  >
                    <h2 className="text-sm font-semibold text-[#111315]">Create Promotional Offer</h2>
                    <div>
                      <label className="block font-medium text-[#5C6066] mb-1">Promo Code *</label>
                      <input
                        type="text"
                        required
                        placeholder="SUMMER750"
                        value={dForm.code}
                        onChange={(e) => setDForm({ ...dForm, code: e.target.value.toUpperCase() })}
                        className="w-full px-3 py-2 font-mono uppercase border border-[#E2E2DF] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#5C6066] mb-1">Offer Title *</label>
                      <input
                        type="text"
                        required
                        placeholder="Seasonal Purchase Credit"
                        value={dForm.title}
                        onChange={(e) => setDForm({ ...dForm, title: e.target.value })}
                        className="w-full px-3 py-2 border border-[#E2E2DF] rounded-lg"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-medium text-[#5C6066] mb-1">Type</label>
                        <select
                          value={dForm.type}
                          onChange={(e) => setDForm({ ...dForm, type: e.target.value as 'fixed' | 'percentage' })}
                          className="w-full px-3 py-2 border border-[#E2E2DF] rounded-lg bg-white"
                        >
                          <option value="fixed">Fixed USD ($)</option>
                          <option value="percentage">Percentage (%)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-medium text-[#5C6066] mb-1">Value</label>
                        <input
                          type="number"
                          min={1}
                          value={dForm.value}
                          onChange={(e) => setDForm({ ...dForm, value: Number(e.target.value) })}
                          className="w-full px-3 py-2 border border-[#E2E2DF] rounded-lg tabular-nums"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-medium text-[#5C6066] mb-1">Max Cap ($)</label>
                        <input
                          type="number"
                          min={0}
                          value={dForm.maxDiscountAmount}
                          onChange={(e) => setDForm({ ...dForm, maxDiscountAmount: Number(e.target.value) })}
                          className="w-full px-3 py-2 border border-[#E2E2DF] rounded-lg tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block font-medium text-[#5C6066] mb-1">Eligibility</label>
                        <select
                          value={dForm.eligibility}
                          onChange={(e) =>
                            setDForm({
                              ...dForm,
                              eligibility: e.target.value as 'All Customers' | 'First-Time Buyers',
                            })
                          }
                          className="w-full px-3 py-2 border border-[#E2E2DF] rounded-lg bg-white"
                        >
                          <option value="All Customers">All Customers</option>
                          <option value="First-Time Buyers">First-Time Buyers</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block font-medium text-[#5C6066] mb-1">Expiration Date</label>
                      <input
                        type="date"
                        value={dForm.expiresAt}
                        onChange={(e) => setDForm({ ...dForm, expiresAt: e.target.value })}
                        className="w-full px-3 py-2 border border-[#E2E2DF] rounded-lg"
                      />
                    </div>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={dForm.combinable}
                        onChange={(e) => setDForm({ ...dForm, combinable: e.target.checked })}
                      />
                      <span>Allow combining with other discounts</span>
                    </label>
                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-lg bg-[#1D4ED8] text-white font-semibold cursor-pointer"
                    >
                      Save Promotional Offer
                    </button>
                  </form>

                  <div className="lg:col-span-7 bg-white border border-[#E2E2DF] rounded-xl p-5 space-y-3">
                    <h2 className="text-sm font-semibold text-[#111315]">Configured Offers</h2>
                    <div className="divide-y divide-[#EFEFED]">
                      {discounts.map((d) => (
                        <div key={d.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                          <div>
                            <div className="font-mono font-bold text-[#111315]">
                              {d.code} · {d.title}
                            </div>
                            <div className="text-[#5C6066]">
                              {d.type === 'fixed' ? formatUSD(d.value) : `${d.value}%`} (Cap: {formatUSD(d.maxDiscountAmount)}) · {d.eligibility} · Expires {d.expiresAt}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={async () => {
                                if (!isAdminVerified) return;
                                await updateDiscountInFirestore(d.id, { active: !d.active });
                                await fetchAdminState(false);
                                onPublicDataChanged();
                              }}
                              className={`px-2.5 py-1 rounded border cursor-pointer ${
                                d.active ? 'border-[#15803D] text-[#15803D]' : 'border-[#E2E2DF] text-[#5C6066]'
                              }`}
                            >
                              {d.active ? 'Active' : 'Paused'}
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                if (!isAdminVerified) return;
                                await deleteDiscountInFirestore(d);
                                await fetchAdminState(false);
                                onPublicDataChanged();
                              }}
                              className="p-1.5 text-[#B91C1C] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 9. UPLOAD IMAGES PAGE (PRD 5.14) */}
              {tab === 'media' && (
                <div className="space-y-6">
                  <div className="bg-white border border-[#E2E2DF] rounded-xl p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h2 className="text-base font-semibold text-[#111315]">Vehicle Image Uploader</h2>
                        <p className="text-xs text-[#5C6066]">
                          Supports multiple JPEG, PNG, or WebP images with automatic client-side compression and upload progress.
                        </p>
                      </div>
                      <select
                        value={uploadTargetVehicleId}
                        onChange={(e) => setUploadTargetVehicleId(e.target.value)}
                        className="px-3 py-2 text-xs border border-[#E2E2DF] rounded-lg bg-white"
                      >
                        <option value="">Upload to Media Library only</option>
                        {vehicles.map((v) => (
                          <option key={v.id} value={v.id}>
                            Attach to: {v.year} {v.make} {v.model}
                          </option>
                        ))}
                      </select>
                    </div>

                    <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#D4D4D0] rounded-xl p-8 text-center cursor-pointer hover:border-[#1D4ED8] transition-colors bg-[#FAFAF9]">
                      <ImagePlus className="w-8 h-8 text-[#5C6066] mb-2" aria-hidden="true" />
                      <span className="text-sm font-semibold text-[#111315]">
                        Select multiple vehicle photographs to compress & upload
                      </span>
                      <span className="text-xs text-[#5C6066] mt-1">
                        JPEG, PNG, or WebP · Max 10 MB per source file
                      </span>
                      <input
                        type="file"
                        multiple
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => handleImageFilesUpload(e.target.files)}
                        className="hidden"
                      />
                    </label>

                    {uploadProgress !== null && (
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs text-[#5C6066]">
                          <span>Compressing & uploading...</span>
                          <span className="font-mono tabular-nums">{uploadProgress}%</span>
                        </div>
                        <div className="h-2 bg-[#EFEFED] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#1D4ED8] transition-all"
                            style={{ width: `${uploadProgress}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="bg-white border border-[#E2E2DF] rounded-xl p-6">
                    <h3 className="text-sm font-semibold text-[#111315] mb-4">
                      Media Library ({mediaAssets.length} assets)
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-4">
                      {mediaAssets.map((m) => (
                        <div key={m.id} className="border border-[#E2E2DF] rounded-lg overflow-hidden bg-[#F8F8F7]">
                          <img src={m.url} alt={m.filename} className="w-full aspect-[4/3] object-cover" />
                          <div className="p-2 flex items-center justify-between gap-2 text-[11px]">
                            <span className="truncate text-[#383B40]">{m.filename}</span>
                            <button
                              type="button"
                              onClick={() => handleDeleteMedia(m)}
                              aria-label={`Delete ${m.filename}`}
                              className="text-[#B91C1C] hover:underline shrink-0 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 10. WEBSITE CONTENT */}
              {tab === 'content' && contentDraft && (
                <form onSubmit={handleSaveContent} className="bg-white border border-[#E2E2DF] rounded-xl p-6 space-y-4 text-xs">
                  <h2 className="text-base font-semibold text-[#111315]">Website Content Management</h2>
                  <div>
                    <label className="block font-medium text-[#5C6066] mb-1">Hero Headline</label>
                    <input
                      type="text"
                      value={contentDraft.heroHeadline}
                      onChange={(e) => setContentDraft({ ...contentDraft, heroHeadline: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#5C6066] mb-1">Hero Subheadline</label>
                    <textarea
                      rows={2}
                      value={contentDraft.heroSubheadline}
                      onChange={(e) => setContentDraft({ ...contentDraft, heroSubheadline: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg"
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-medium text-[#5C6066] mb-1">Promotional Top Banner Text</label>
                      <input
                        type="text"
                        value={contentDraft.promoBannerText}
                        onChange={(e) => setContentDraft({ ...contentDraft, promoBannerText: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg"
                      />
                    </div>
                    <div className="flex items-end pb-2">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={contentDraft.promoBannerEnabled}
                          onChange={(e) =>
                            setContentDraft({ ...contentDraft, promoBannerEnabled: e.target.checked })
                          }
                        />
                        <span>Display promotional banner</span>
                      </label>
                    </div>
                  </div>
                  <div>
                    <label className="block font-medium text-[#5C6066] mb-1">About Us Body</label>
                    <textarea
                      rows={4}
                      value={contentDraft.aboutBody}
                      onChange={(e) => setContentDraft({ ...contentDraft, aboutBody: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer"
                  >
                    Save Website Content
                  </button>
                </form>
              )}

              {/* 11. WEBSITE SETTINGS */}
              {tab === 'settings' && settingsDraft && (
                <form onSubmit={handleSaveSettings} className="bg-white border border-[#E2E2DF] rounded-xl p-6 space-y-5 text-xs">
                  <h2 className="text-base font-semibold text-[#111315]">Business Contact & External Shipping Settings</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-medium text-[#5C6066] mb-1">Business Name</label>
                      <input
                        type="text"
                        value={settingsDraft.businessName}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, businessName: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#5C6066] mb-1">WhatsApp Contact Number</label>
                      <input
                        type="text"
                        value={settingsDraft.whatsappNumber}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, whatsappNumber: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#5C6066] mb-1">Telephone Number</label>
                      <input
                        type="text"
                        value={settingsDraft.phoneNumber}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, phoneNumber: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#5C6066] mb-1">Contact Email</label>
                      <input
                        type="email"
                        value={settingsDraft.email}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, email: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#5C6066] mb-1">External Shipping Website Name</label>
                      <input
                        type="text"
                        value={settingsDraft.externalShippingName}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, externalShippingName: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#5C6066] mb-1">External Shipping Website URL</label>
                      <input
                        type="url"
                        value={settingsDraft.externalShippingUrl}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, externalShippingUrl: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-medium text-[#5C6066] mb-1">Customer Shipping Tracking Instructions</label>
                      <textarea
                        rows={2}
                        value={settingsDraft.shippingInstructions}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, shippingInstructions: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-[#E2E2DF] rounded-lg"
                      />
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settingsDraft.showSampleInventoryNotice}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, showSampleInventoryNotice: e.target.checked })
                      }
                    />
                    <span>Show sample inventory notice banner on storefront</span>
                  </label>
                  <div>
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer"
                    >
                      Save Website Settings
                    </button>
                  </div>
                </form>
              )}

              {/* 12. REPORTS & AUDIT LOG */}
              {tab === 'reports' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white border border-[#E2E2DF] rounded-xl p-5 space-y-3">
                      <h2 className="text-sm font-semibold text-[#111315]">Firestore Operations Summary</h2>
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="p-3 rounded-lg bg-[#F8F8F7] border border-[#E2E2DF]">
                          <div className="text-[#5C6066]">Catalog Value</div>
                          <div className="font-mono text-base font-bold text-[#111315] mt-0.5 tabular-nums">
                            {formatUSD(vehicles.reduce((s, v) => s + v.price, 0))}
                          </div>
                        </div>
                        <div className="p-3 rounded-lg bg-[#F8F8F7] border border-[#E2E2DF]">
                          <div className="text-[#5C6066]">Confirmed Order Value</div>
                          <div className="font-mono text-base font-bold text-[#059669] mt-0.5 tabular-nums">
                            {formatUSD(totalConfirmedRevenue)}
                          </div>
                        </div>
                        <div className="p-3 rounded-lg bg-[#F8F8F7] border border-[#E2E2DF]">
                          <div className="text-[#5C6066]">Average Listing Price</div>
                          <div className="font-mono text-base font-bold text-[#111315] mt-0.5 tabular-nums">
                            {formatUSD(vehicles.length > 0 ? Math.round(vehicles.reduce((s, v) => s + v.price, 0) / vehicles.length) : 0)}
                          </div>
                        </div>
                        <div className="p-3 rounded-lg bg-[#F8F8F7] border border-[#E2E2DF]">
                          <div className="text-[#5C6066]">Reserved / Sold Units</div>
                          <div className="font-mono text-base font-bold text-[#111315] mt-0.5 tabular-nums">
                            {reservedVehiclesCount + soldVehiclesCount} / {vehicles.length}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white border border-[#E2E2DF] rounded-xl p-5">
                      <div className="flex items-center gap-2 mb-3">
                        <ShieldCheck className="w-4 h-4 text-[#059669]" aria-hidden="true" />
                        <h2 className="text-sm font-semibold text-[#111315]">Sensitive Action Audit Log</h2>
                      </div>
                      <div className="max-h-96 overflow-y-auto divide-y divide-[#EFEFED] text-xs">
                        {auditLogs.map((log) => (
                          <div key={log.id} className="py-2.5">
                            <div className="flex justify-between gap-2">
                              <span className="font-semibold text-[#111315]">{log.action}</span>
                              <span className="font-mono text-[#71767C] tabular-nums">{formatDateTime(log.timestamp)}</span>
                            </div>
                            <p className="text-[#5C6066] mt-0.5">{log.details}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
