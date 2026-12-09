import { useState, useEffect, useCallback } from "react";
import { useWorkbenchData } from "./hooks/useWorkbenchData.js";
import { tokenManager } from "./api/tokenManager.js";
import { cmsApi } from "./api/cmsEndpoints.js";
import { AppHeader } from "./components/layout/AppHeader.jsx";
import { AppFooter } from "./components/layout/AppFooter.jsx";
import { GlobalFilterBar } from "./components/filters/GlobalFilterBar.jsx";
import { MainNavigationTabs } from "./components/navigation/MainNavigationTabs.jsx";
import { SummaryGrid } from "./components/summary/SummaryGrid.jsx";
import { WorkbenchTable } from "./components/table/WorkbenchTable.jsx";
import { AdminGuidance } from "./components/guidance/AdminGuidance.jsx";
import { RegistrasiView } from "./components/registrasi/RegistrasiView.jsx";
import { PresensiMonitoringView } from "./components/presensi/PresensiMonitoringView.jsx";
import { Toast } from "./components/feedback/Toast.jsx";
import { CmsConnectionBanner } from "./components/feedback/CmsConnectionBanner.jsx";
import { stitchMock } from "./data/stitchMock.js";
import { buildWaMessage, openWhatsAppDirectly, cleanBatchLabel } from "./services/waService.js";
import { reminderTrackingService } from "./services/reminderTrackingService.js";
import { templateService, DEFAULT_TEMPLATES } from "./services/templateService.js";
import { MessageTemplateModal } from "./components/registrasi/MessageTemplateModal.jsx";
import { ManualInfaqModal } from "./components/table/ManualInfaqModal.jsx";
import { ManualInfaqHistoryModal } from "./components/table/ManualInfaqHistoryModal.jsx";
import { manualInfaqService } from "./services/manualInfaqService.js";
import { formatRupiah } from "./services/formatters.js";
import { getUserDisplayName } from "./services/supabaseAuth.js";
import { ActivityLogModal } from "./components/auth/ActivityLogModal.jsx";
import { RoleManagerModal } from "./components/auth/RoleManagerModal.jsx";
import {
  DAILY_WA_TARGET_LIMIT,
  emptyWaDailyQuota,
  waDailyQuotaService,
} from "./services/waDailyQuotaService.js";
import { uiPrefsService } from "./services/uiPrefsService.js";

function toastCopy(action) {
  if (action.waType === "infaq") {
    return { icon: "payments", subtitle: "Template Infaq Komitmen" };
  }
  if (action.waType === "presensi") {
    return { icon: "event_busy", subtitle: "Template Konfirmasi Kehadiran" };
  }
  if (action.waType === "kelas" || action.waType === "registrasi") {
    return { icon: "event_available", subtitle: "Template Konfirmasi Pilih Kelas" };
  }
  return { icon: "outgoing_mail", subtitle: "Template Pengingat WA" };
}

/** Email admin biasa yang diizinkan mengundurkan peserta (selain super_admin). */
const WITHDRAW_ALLOWED_ADMIN_EMAILS = new Set(["adhistoteles@gmail.com"]);

/** Email admin biasa yang diizinkan kirim WA infaq (selain super_admin). */
const INFAQ_WA_ALLOWED_ADMIN_EMAILS = new Set(["quranbestakademi@gmail.com"]);

export default function App({ currentUser = null, currentRole = "admin", onSignOut }) {
  const isSuperAdmin = currentRole === "super_admin";
  const currentEmail = String(currentUser?.email || "").trim().toLowerCase();
  const canWithdrawParticipants =
    isSuperAdmin || WITHDRAW_ALLOWED_ADMIN_EMAILS.has(currentEmail);
  const canSendInfaqWa =
    isSuperAdmin || INFAQ_WA_ALLOWED_ADMIN_EMAILS.has(currentEmail);
  const {
    data,
    loading,
    loadingLabel,
    error,
    authStatus,
    refreshData,
    reloadData,
    retryConnection,
    onSelectionChange,
    selectedFilters,
    filtersReady,
    batchesPending,
    dayFilter,
  } = useWorkbenchData();

  // Primary tab: monitoring | presensi | registrasi (persist biar tetap sama setelah pindah app/tab)
  const [mainTab, setMainTab] = useState(() => {
    const saved = uiPrefsService.getKey("mainTab", "monitoring");
    return ["monitoring", "presensi", "registrasi"].includes(saved) ? saved : "monitoring";
  });

  // Monitoring sub-filters
  const [activeTab, setActiveTab] = useState(() => {
    const saved = uiPrefsService.getKey("monitoringTab", "all");
    return ["all", "absent", "overdue"].includes(saved) ? saved : "all";
  });
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    uiPrefsService.set({ mainTab, monitoringTab: activeTab });
  }, [mainTab, activeTab]);
  const [toast, setToast] = useState(null);
  const [pendingRegistrasiCount, setPendingRegistrasiCount] = useState(null);
  const [isActivityLogOpen, setIsActivityLogOpen] = useState(false);
  const [isManualInfaqHistoryOpen, setIsManualInfaqHistoryOpen] = useState(false);
  const [isRoleManagerOpen, setIsRoleManagerOpen] = useState(false);
  const [waDailyQuota, setWaDailyQuota] = useState(() => (currentUser ? emptyWaDailyQuota() : null));

  const adminProfile = tokenManager.getAdminProfile();

  const refreshWaDailyQuota = useCallback(async () => {
    if (!currentUser?.id) {
      setWaDailyQuota(null);
      return null;
    }
    try {
      const quota = await waDailyQuotaService.fetchTodayQuota();
      setWaDailyQuota(quota);
      return quota;
    } catch (err) {
      console.warn("Gagal memuat kuota WA harian:", err);
      return null;
    }
  }, [currentUser?.id]);

  function warnIfWaDailyLimit(quota) {
    if (!quota?.atLimit) return;
    showTimedToast(
      {
        icon: "warning",
        title: `Batas harian tercapai (${quota.targetCount}/${quota.limit})`,
        subtitle: `Akun ini sudah menghubungi ${DAILY_WA_TARGET_LIMIT} target WA hari ini. Kurangi dulu agar tidak terdeteksi spam.`,
      },
      5200
    );
  }

  useEffect(() => {
    refreshWaDailyQuota();
  }, [refreshWaDailyQuota]);

  // Fallback headers & footers
  const headerData = {
    ...(stitchMock.header || {}),
    adminName: currentUser
      ? getUserDisplayName(currentUser)
      : adminProfile?.fullname || stitchMock.header?.adminName || "Admin QuranBest",
    adminRole: currentUser?.email || adminProfile?.email || stitchMock.header?.adminRole || "Akademi Admin",
    roleBadge: currentUser ? (isSuperAdmin ? "Super Admin" : "Admin") : null,
    syncLabel: loading
      ? loadingLabel || "Memuat Data..."
      : authStatus.isExpired
      ? "Sesi Berakhir (401)"
      : authStatus.hasToken
      ? "Live CMS Terhubung"
      : "Mode Prototipe",
    isLive: authStatus.hasToken && !authStatus.isExpired,
  };

  const footerData = stitchMock.footer;

  function handleRefresh() {
    setToast({
      icon: "sync",
      title: "Menyinkronkan Data...",
      subtitle: "Mengambil data presensi & komitmen terbaru dari CMS",
    });
    refreshData?.().then(() => {
      setToast({
        icon: "check_circle",
        title: "Sinkronisasi Berhasil",
        subtitle: "Data workbench telah diperbarui",
      });
      window.setTimeout(() => setToast(null), 2500);
    });
  }

  // Monitoring templates state (Category: 'monitoring')
  const [isMonTemplateModalOpen, setIsMonTemplateModalOpen] = useState(false);
  const [monTemplates, setMonTemplates] = useState(() =>
    DEFAULT_TEMPLATES.filter((t) => t.category === "monitoring")
  );

  // Fetch monitoring templates dari Supabase
  useEffect(() => {
    templateService.fetchTemplatesByCategory("monitoring").then((res) => {
      if (Array.isArray(res) && res.length > 0) {
        setMonTemplates(res);
      }
    });
  }, []);

  async function handleSendWa(student, action) {
    if (action?.waType === "infaq" && !canSendInfaqWa) {
      setToast({
        icon: "lock",
        title: "WA Infaq terkunci",
        subtitle: "Akun ini tidak diizinkan mengirim pengingat WA infaq",
      });
      window.setTimeout(() => setToast(null), 2800);
      return;
    }

    // Batch diambil dari baris santri (bisa berbeda-beda saat beberapa batch dipilih)
    const targetBatch = student.batchNo || selectedFilters.batchId || data.filters.selected?.batchId;
    const activeBatchObj = data.filters?.batches?.find((b) => String(b.id) === String(targetBatch));
    const batchName = activeBatchObj?.label || targetBatch || "16";
    const phone = student.rawPhone || student.phoneDisplay;
    // Di mode gabungan hari, kelas diambil dari baris santri (bukan dari dropdown Kelas)
    const targetClass = student.classId || selectedFilters.classId || data.filters.selected?.classId;
    const targetWeek = selectedFilters.weekId || data.filters.selected?.weekId || 1;

    // Cari template default aktif dari tabel message_templates Supabase
    const statusKey = action.waType === "infaq" ? "infaq" : "presensi";
    const activeTemplate =
      monTemplates.find((t) => t.status_key === statusKey && t.is_default) ||
      monTemplates.find((t) => t.status_key === statusKey);

    let message = "";
    if (activeTemplate && activeTemplate.content) {
      message = templateService.interpolate(activeTemplate.content, {
        nama: student.name || "Sahabat",
        batch: cleanBatchLabel(batchName),
        level: student.classLevel && student.classLevel !== "Tanpa Level" ? student.classLevel : "Belum ditentukan",
        pekan: String(targetWeek),
        kehadiran_pekan_ini: student.presence?.label || "Tidak Hadir",
        skor_kehadiran: student.history?.score || "-",
        // nominal_infaq = komitmen pekanan yang dipilih santri
        // status_infaq = total valid yang sudah ditunaikan
        nominal_infaq:
          Number(student.weeklyCommitmentValue) > 0
            ? `${formatRupiah(student.weeklyCommitmentValue)}/pekan`
            : "Belum ada komitmen",
        status_infaq: student.validAmount || formatRupiah(0),
      });
    } else {
      message = buildWaMessage({
        waType: action.waType,
        student,
        batchName,
        regUrl: student.regUrl,
      });
    }

    const opened = openWhatsAppDirectly({ phone, message });

    if (!opened) {
      setToast({
        icon: "error",
        title: `Nomor WA Tidak Valid untuk ${student.name}`,
        subtitle: "Anggota tidak memiliki nomor WhatsApp yang terdaftar",
      });
      window.setTimeout(() => setToast(null), 3000);
      return;
    }

    // Catat ke Cloud Database Supabase
    await reminderTrackingService.recordReminder({
      domain: action.domain || action.waType,
      memberId: student.memberId || student.id,
      contextId: action.contextId || (action.waType === "presensi" ? `batch_${targetBatch}_pekan_${targetWeek}` : `batch_${targetBatch}`),
      memberName: student.name,
      memberPhone: phone,
      batchId: targetBatch ? Number(targetBatch) : null,
      classId: targetClass ? Number(targetClass) : null,
      notes: activeTemplate?.title || action.detail || "",
      currentCount: action.currentCount || 0,
    });

    refreshData?.();
    const quota = await refreshWaDailyQuota();

    setToast({
      icon: action.waType === "infaq" ? "payments" : "event_busy",
      title: `WhatsApp Terkirim: ${student.name}`,
      subtitle: `Menggunakan "${activeTemplate?.title || "Template Resmi"}" • WA hari ini ${quota?.targetCount ?? "-"}/${quota?.limit ?? DAILY_WA_TARGET_LIMIT} target`,
    });
    window.setTimeout(() => setToast(null), 2000);

    // Warning terpisah agar tetap terbaca setelah toast sukses
    if (quota?.atLimit) {
      window.setTimeout(() => warnIfWaDailyLimit(quota), 2100);
    }
  }

  // Input manual infaq: modal dibaca dari data terbaru (rowKey) agar rincian ikut ter-update setelah simpan
  const [manualInfaqRowKey, setManualInfaqRowKey] = useState(null);
  const manualInfaqStudent = manualInfaqRowKey
    ? (data.table?.students || []).find((s) => s.rowKey === manualInfaqRowKey) || null
    : null;
  const manualInfaqBatchLabel = manualInfaqStudent
    ? data.filters?.batches?.find((b) => String(b.id) === String(manualInfaqStudent.batchNo))?.label ||
      `Batch ${manualInfaqStudent.batchNo}`
    : "";

  function showTimedToast(nextToast, ms = 2800) {
    setToast(nextToast);
    window.setTimeout(() => setToast(null), ms);
  }

  async function handleSubmitManualInfaq({ amount, transactionDate, notes, proofFile }) {
    if (!isSuperAdmin) {
      throw new Error("Hanya Super Admin yang dapat menginput infaq manual.");
    }
    const student = manualInfaqStudent;
    if (!student?.memberId || !student.batchNo) {
      throw new Error("Data member atau batch tidak lengkap.");
    }
    await manualInfaqService.create({
      memberId: student.memberId,
      memberName: student.name,
      batchId: student.batchNo,
      classId: student.classId,
      amount,
      transactionDate,
      notes,
      proofFile,
    });
    await reloadData?.();
    showTimedToast({
      icon: "payments",
      title: `Infaq Manual Tersimpan: ${student.name}`,
      subtitle: proofFile
        ? `${formatRupiah(amount)} + foto bukti ditambahkan ke Valid Masuk`
        : `${formatRupiah(amount)} ditambahkan ke Valid Masuk`,
    });
  }

  async function handleDeleteManualInfaq(entry) {
    if (!isSuperAdmin) {
      throw new Error("Hanya Super Admin yang dapat menghapus infaq manual.");
    }
    await manualInfaqService.remove(entry);
    await reloadData?.();
    showTimedToast({
      icon: "delete",
      title: "Infaq Manual Dihapus",
      subtitle: `${formatRupiah(entry.amount)} dikurangi dari Valid Masuk`,
    });
  }

  async function handleUpdateManualInfaq(entry, patch) {
    if (!isSuperAdmin) {
      throw new Error("Hanya Super Admin yang dapat mengedit infaq manual.");
    }
    const updated = await manualInfaqService.update(entry, patch);
    await reloadData?.();
    showTimedToast({
      icon: "edit",
      title: "Infaq Manual Diperbarui",
      subtitle: patch?.proofFile
        ? `${formatRupiah(patch.amount)} • bukti TF diganti`
        : patch?.removeProof
        ? `${formatRupiah(patch.amount)} • bukti TF dihapus`
        : `${formatRupiah(patch.amount)} disimpan`,
    });
    return updated;
  }

  // Batch name string for subcomponents
  const activeBatchObj = data.filters?.batches?.find(
    (b) => String(b.id) === String(selectedFilters.batchId || data.filters.selected?.batchId)
  );
  const currentBatchLabel = activeBatchObj?.label || "Batch 14 (Aktif)";

  // Nama file CSV Monitoring: batch terpilih + kelas terpilih (tanpa detail hari/jam/level)
  const selectedBatchLabels = (selectedFilters.batchIds || [])
    .map((id) => data.filters?.batches?.find((b) => String(b.id) === String(id))?.label || `Batch ${id}`)
    .join(" ");
  const selectedClassLabel =
    data.filters?.classes?.find((c) => String(c.id) === String(selectedFilters.classId))?.label?.split(" • ")[0] || "";
  const monitoringExportParts = [selectedBatchLabels, selectedClassLabel];
  const currentBatchIds = selectedFilters.batchIds?.length
    ? selectedFilters.batchIds
    : selectedFilters.batchId
    ? [selectedFilters.batchId]
    : [];
  const currentBatchIdsKey = currentBatchIds.join(",");

  // Sinkronisasi data real pendaftar (status wait) untuk badge tab registrasi & info bar
  useEffect(() => {
    if (!tokenManager.hasValidAuth()) {
      setPendingRegistrasiCount(25); // mode mock/offline
      return;
    }

    const ids = currentBatchIdsKey ? currentBatchIdsKey.split(",") : [];
    if (ids.length === 0) {
      setPendingRegistrasiCount(0);
      return;
    }

    let isMounted = true;
    Promise.all(
      ids.map((batchId) =>
        cmsApi
          .getClassRegisters({ batch: batchId, status: "wait", limit: 10 })
          .then((res) => res?.total || (Array.isArray(res?.data) ? res.data.length : 0))
          .catch(() => 0)
      )
    )
      .then((counts) => {
        if (!isMounted) return;
        setPendingRegistrasiCount(counts.reduce((sum, n) => sum + (Number(n) || 0), 0));
      })
      .catch((err) => {
        console.warn("Gagal sinkronisasi pending registrasi count:", err);
      });

    return () => {
      isMounted = false;
    };
  }, [currentBatchIdsKey]);

  return (
    <>
      <AppHeader
        header={headerData}
        waDailyQuota={currentUser ? waDailyQuota : null}
        onOpenActivity={currentUser ? () => setIsActivityLogOpen(true) : undefined}
        onOpenRoles={isSuperAdmin ? () => setIsRoleManagerOpen(true) : undefined}
        onSignOut={onSignOut}
      />
      <main className="w-full pt-14 sm:pt-16 bg-page min-h-[calc(100vh-56px)] sm:min-h-[calc(100vh-64px)] flex-1">
        <div className="flex flex-col w-full">
          <Toast toast={toast} />
          <div className="w-full max-w-[1600px] mx-auto px-3 sm:px-margin-tablet lg:px-margin-desktop py-4 sm:py-space-xl space-y-4 sm:space-y-space-xl">
            <CmsConnectionBanner
              expired={authStatus.isExpired}
              error={loading ? null : error}
              onRetry={retryConnection}
            />
            {/* Global Control Plane Bar */}
            <GlobalFilterBar
              filters={data.filters}
              selection={filtersReady ? selectedFilters : data.filters.selected}
              batchesPending={batchesPending}
              onSelectionChange={onSelectionChange}
              activeMainTab={mainTab}
              dayFilter={dayFilter}
            />

            {/* Main Tabs: Kelas & Infaq · Presensi · Registrasi */}
            <MainNavigationTabs
              activeTab={mainTab}
              onTabChange={setMainTab}
              pendingCount={pendingRegistrasiCount ?? 0}
            />

            {/* Tab 1: Monitoring Kelas & Infaq */}
            {mainTab === "monitoring" && (
              <>
                <SummaryGrid
                  infaq={data.infaq}
                  promoted={data.promoted}
                />
                <WorkbenchTable
                  table={data.table}
                  selectedWeek={selectedFilters.weekId || data.filters.selected?.weekId}
                  activeTab={activeTab}
                  searchQuery={searchQuery}
                  onTabChange={setActiveTab}
                  onSearchChange={setSearchQuery}
                  onSendWa={handleSendWa}
                  canSendInfaqWa={canSendInfaqWa}
                  onManualInfaq={isSuperAdmin ? (student) => setManualInfaqRowKey(student.rowKey) : undefined}
                  onOpenManualInfaqHistory={isSuperAdmin ? () => setIsManualInfaqHistoryOpen(true) : undefined}
                  onRefresh={handleRefresh}
                  onOpenTemplates={() => setIsMonTemplateModalOpen(true)}
                  exportFileParts={monitoringExportParts}
                />
                <AdminGuidance />
              </>
            )}

            {/* Tab 2: Monitoring Presensi (partisipasi & kehadiran per kategori) */}
            {mainTab === "presensi" && (
              <PresensiMonitoringView attendance={data.attendance} />
            )}

            {/* Tab 3: Registrasi */}
            {mainTab === "registrasi" && (
              <RegistrasiView
                onShowToast={(nextToast) => showTimedToast(nextToast, 2000)}
                selectedBatchLabel={currentBatchLabel}
                selectedBatchId={selectedFilters.batchId || data.filters.selected?.batchId}
                selectedBatchIds={selectedFilters.batchIds || []}
                batchOptions={data.filters?.batches || []}
                onPendingCountChange={setPendingRegistrasiCount}
                canWithdrawParticipants={canWithdrawParticipants}
                onWaSent={async () => {
                  const quota = await refreshWaDailyQuota();
                  if (quota?.atLimit) {
                    window.setTimeout(() => warnIfWaDailyLimit(quota), 2100);
                  }
                }}
              />
            )}
          </div>
        </div>

        {/* Modal Pengaturan Template Pesan Monitoring */}
        <MessageTemplateModal
          category="monitoring"
          previewData={{
            pekan: selectedFilters.weekId || data.filters.selected?.weekId,
            batch: activeBatchObj ? cleanBatchLabel(activeBatchObj.label) : null,
          }}
          isOpen={isMonTemplateModalOpen}
          onClose={() => setIsMonTemplateModalOpen(false)}
          templates={monTemplates}
          onTemplatesChange={setMonTemplates}
          onShowToast={setToast}
        />

        <ManualInfaqModal
          isOpen={Boolean(manualInfaqStudent)}
          student={manualInfaqStudent}
          batchLabel={manualInfaqBatchLabel}
          onClose={() => setManualInfaqRowKey(null)}
          onSubmit={handleSubmitManualInfaq}
          onDelete={handleDeleteManualInfaq}
          onUpdate={handleUpdateManualInfaq}
          canEditEntry={() => isSuperAdmin}
          canDeleteEntry={() => isSuperAdmin}
        />

        <ManualInfaqHistoryModal
          isOpen={isManualInfaqHistoryOpen}
          batchIds={selectedFilters.batchIds || []}
          batchOptions={data.filters?.batches || []}
          onClose={() => setIsManualInfaqHistoryOpen(false)}
          onDelete={async (entry) => {
            await handleDeleteManualInfaq(entry);
          }}
          onUpdate={handleUpdateManualInfaq}
          canEditEntry={() => isSuperAdmin}
          canDeleteEntry={() => isSuperAdmin}
        />

        <ActivityLogModal
          isOpen={isActivityLogOpen}
          currentUser={currentUser}
          isSuperAdmin={isSuperAdmin}
          onClose={() => setIsActivityLogOpen(false)}
        />

        {isSuperAdmin && (
          <RoleManagerModal
            isOpen={isRoleManagerOpen}
            currentUser={currentUser}
            onClose={() => setIsRoleManagerOpen(false)}
            onShowToast={(nextToast) => {
              setToast(nextToast);
              window.setTimeout(() => setToast(null), 2800);
            }}
          />
        )}
      </main>
      <AppFooter footer={footerData} />
    </>
  );
}
