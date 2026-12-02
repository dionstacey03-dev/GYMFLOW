import React, { useMemo, useState } from 'react';
import { Plus, Wrench, Edit2, Trash2, AlertTriangle, Download } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useGymData } from '../contexts/GymDataContext';
import { useToast } from '../contexts/ToastContext';
import { ClayButton, ClayCard, ClayInput, ClaySelect, SearchBar, StatusBadge } from '../components/ui/ClayPrimitives';
import { ConfirmDialog, Modal } from '../components/ui/Overlays';
import { DataTable } from '../components/ui/DataDisplay';
import { addDaysISO, exportToCSV, formatCurrency, formatDate, getTodayISO } from '../utils/formatters';
import { hasPermission } from '../utils/rbac';
import type { Equipment, EquipmentCondition, EquipmentStatus } from '../types/gym';

export function EquipmentPage() {
  const { user } = useAuth();
  const { equipment, maintenanceRecords, settings, saveEquipment, deleteEquipment, addMaintenanceRecord } = useGymData();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'inventory' | 'maintenance'>('inventory');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Equipment | null>(null);
  const [maintTarget, setMaintTarget] = useState<Equipment | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Equipment | null>(null);

  // Equipment form
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Cardio');
  const [quantity, setQuantity] = useState('4');
  const [location, setLocation] = useState('Main Lift Bay');
  const [purchaseDate, setPurchaseDate] = useState(getTodayISO());
  const [warrantyExpiry, setWarrantyExpiry] = useState(addDaysISO(getTodayISO(), 730));
  const [nextMaintenanceDate, setNextMaintenanceDate] = useState(addDaysISO(getTodayISO(), 30));
  const [condition, setCondition] = useState<EquipmentCondition>('excellent');
  const [status, setStatus] = useState<EquipmentStatus>('available');

  // Maintenance log form
  const [maintType, setMaintType] = useState<'routine' | 'repair' | 'inspection'>('routine');
  const [technician, setTechnician] = useState('');
  const [cost, setCost] = useState('5000');
  const [maintStatus, setMaintStatus] = useState<'scheduled' | 'in_progress' | 'completed'>('scheduled');
  const [maintNotes, setMaintNotes] = useState('');

  const canManage = hasPermission(user?.role, 'manage_equipment') || user?.role === 'owner' || user?.role === 'admin';
  const isAdmin = user?.role === 'owner' || user?.role === 'admin';
  const today = getTodayISO();
  const dueSoonThreshold = addDaysISO(today, 7);

  const maintenanceDue = useMemo(
    () =>
      equipment.filter(
        (e) =>
          e.status === 'under_maintenance' ||
          e.status === 'out_of_service' ||
          (e.nextMaintenanceDate && e.nextMaintenanceDate <= dueSoonThreshold)
      ),
    [equipment, dueSoonThreshold]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return equipment
      .filter((e) => (statusFilter === 'all' ? true : e.status === statusFilter))
      .filter((e) =>
        !q ? true : e.name.toLowerCase().includes(q) || e.category.toLowerCase().includes(q) || e.location.toLowerCase().includes(q)
      );
  }, [equipment, statusFilter, search]);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setCategory('Cardio');
    setQuantity('2');
    setLocation('Cardio Zone');
    setPurchaseDate(today);
    setWarrantyExpiry(addDaysISO(today, 730));
    setNextMaintenanceDate(addDaysISO(today, 60));
    setCondition('excellent');
    setStatus('available');
    setFormOpen(true);
  };

  const openEdit = (item: Equipment) => {
    setEditing(item);
    setName(item.name);
    setCategory(item.category);
    setQuantity(String(item.quantity));
    setLocation(item.location);
    setPurchaseDate(item.purchaseDate);
    setWarrantyExpiry(item.warrantyExpiry);
    setNextMaintenanceDate(item.nextMaintenanceDate);
    setCondition(item.condition);
    setStatus(item.status);
    setFormOpen(true);
  };

  const handleSaveEquipment = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveEquipment(
      {
        name: name.trim(),
        category: category.trim(),
        quantity: Math.max(0, Number(quantity) || 1),
        purchaseDate,
        warrantyExpiry,
        lastMaintenanceDate: editing?.lastMaintenanceDate || today,
        nextMaintenanceDate,
        condition,
        status,
        location: location.trim(),
      },
      editing?.id
    );
    showToast(editing ? 'Equipment updated' : 'Equipment added', 'success');
    setFormOpen(false);
  };

  const handleSaveMaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!maintTarget) return;
    await addMaintenanceRecord({
      equipmentId: maintTarget.id,
      equipmentName: maintTarget.name,
      date: today,
      type: maintType,
      technician: technician.trim() || 'Club Technician',
      cost: Math.max(0, Number(cost) || 0),
      notes: maintNotes.trim(),
      status: maintStatus,
    });
    showToast('Maintenance log recorded', 'success', maintTarget.name);
    setMaintTarget(null);
    setTechnician('');
    setMaintNotes('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold text-[var(--gf-text)]">Equipment & Maintenance</h2>
          <p className="text-xs text-[var(--gf-text-muted)] mt-0.5">
            Asset quantities, warranties, condition tracking, and service reminders
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ClayButton
            variant="secondary"
            icon={<Download className="w-4 h-4" />}
            onClick={() => {
              exportToCSV(
                equipment.map((e) => ({
                  Name: e.name,
                  Category: e.category,
                  Quantity: e.quantity,
                  Location: e.location,
                  Condition: e.condition,
                  Status: e.status,
                  NextMaintenance: e.nextMaintenanceDate,
                  WarrantyExpiry: e.warrantyExpiry,
                })),
                'gymflow-equipment'
              );
              showToast('Equipment report exported', 'success');
            }}
          >
            Export CSV
          </ClayButton>
          {canManage && (
            <ClayButton icon={<Plus className="w-4 h-4" />} onClick={openAdd}>
              Add Equipment
            </ClayButton>
          )}
        </div>
      </div>

      {maintenanceDue.length > 0 && (
        <ClayCard className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[var(--gf-warning)]/15 text-[var(--gf-warning)] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--gf-text)]">
              {maintenanceDue.length} equipment items require inspection or service
            </p>
            <p className="text-xs text-[var(--gf-text-muted)] mt-0.5">
              {maintenanceDue.map((e) => `${e.name} (${e.status.replace(/_/g, ' ')})`).join(' · ')}
            </p>
          </div>
        </ClayCard>
      )}

      <div className="inline-flex items-center gap-1 p-1 clay-inset rounded-2xl">
        {[
          { id: 'inventory', label: `Inventory (${equipment.length})` },
          { id: 'maintenance', label: `Service Log (${maintenanceRecords.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              tab === t.id
                ? 'bg-[var(--gf-primary)] text-white shadow-sm'
                : 'text-[var(--gf-text-muted)] hover:text-[var(--gf-text)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'inventory' ? (
        <ClayCard className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <SearchBar value={search} onChange={setSearch} placeholder="Search equipment, category, or zone..." />
            </div>
            <div className="sm:w-52">
              <ClaySelect
                aria-label="Filter equipment status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                options={[
                  { value: 'all', label: 'All Statuses' },
                  { value: 'available', label: 'Available' },
                  { value: 'in_use', label: 'In Use' },
                  { value: 'under_maintenance', label: 'Under Maintenance' },
                  { value: 'out_of_service', label: 'Out of Service' },
                ]}
              />
            </div>
          </div>

          <DataTable
            columns={[
              {
                key: 'name',
                header: 'Asset',
                render: (e) => (
                  <div>
                    <p className="font-semibold text-[var(--gf-text)]">{e.name}</p>
                    <p className="text-xs text-[var(--gf-text-muted)]">
                      {e.category} · {e.location}
                    </p>
                  </div>
                ),
              },
              { key: 'qty', header: 'Qty', align: 'right', render: (e) => <span className="tabular-nums font-semibold">{e.quantity}</span> },
              { key: 'condition', header: 'Condition', render: (e) => <StatusBadge status={e.condition} /> },
              { key: 'status', header: 'Status', render: (e) => <StatusBadge status={e.status} /> },
              {
                key: 'nextMaint',
                header: 'Next Service',
                render: (e) => <span className="tabular-nums text-xs">{formatDate(e.nextMaintenanceDate)}</span>,
              },
              {
                key: 'actions',
                header: 'Actions',
                align: 'right',
                render: (e) =>
                  canManage ? (
                    <div className="inline-flex items-center gap-1">
                      <ClayButton
                        size="sm"
                        variant="ghost"
                        onClick={() => setMaintTarget(e)}
                        icon={<Wrench className="w-3.5 h-3.5" />}
                      >
                        Service
                      </ClayButton>
                      <button
                        type="button"
                        aria-label={`Edit ${e.name}`}
                        onClick={() => openEdit(e)}
                        className="p-2 rounded-xl text-[var(--gf-text-muted)] hover:text-[var(--gf-text)] cursor-pointer"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          aria-label={`Delete ${e.name}`}
                          onClick={() => setDeleteTarget(e)}
                          className="p-2 rounded-xl text-[var(--gf-text-muted)] hover:text-[var(--gf-error)] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ) : null,
              },
            ]}
            data={filtered}
            rowKey={(e) => e.id}
          />
        </ClayCard>
      ) : (
        <ClayCard>
          <DataTable
            columns={[
              { key: 'equip', header: 'Equipment', render: (r) => <span className="font-semibold">{r.equipmentName}</span> },
              { key: 'type', header: 'Type', render: (r) => <span className="capitalize">{r.type}</span> },
              { key: 'tech', header: 'Technician', render: (r) => r.technician },
              { key: 'date', header: 'Date', render: (r) => <span className="tabular-nums text-xs">{formatDate(r.date)}</span> },
              { key: 'cost', header: 'Cost', align: 'right', render: (r) => formatCurrency(r.cost, settings.currency) },
              { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
            ]}
            data={maintenanceRecords}
            rowKey={(r) => r.id}
          />
        </ClayCard>
      )}

      {/* Add / Edit Equipment Modal */}
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? `Edit ${editing.name}` : 'Add Equipment'}>
        <form onSubmit={handleSaveEquipment} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ClayInput label="Equipment Name" value={name} onChange={(e) => setName(e.target.value)} required />
            <ClayInput label="Category" value={category} onChange={(e) => setCategory(e.target.value)} required />
            <ClayInput label="Quantity" type="number" min={0} value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
            <ClayInput label="Zone / Location" value={location} onChange={(e) => setLocation(e.target.value)} required />
            <ClayInput label="Purchase Date" type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} />
            <ClayInput label="Warranty Expiry" type="date" value={warrantyExpiry} onChange={(e) => setWarrantyExpiry(e.target.value)} />
            <ClayInput label="Next Maintenance Date" type="date" value={nextMaintenanceDate} onChange={(e) => setNextMaintenanceDate(e.target.value)} />
            <ClaySelect
              label="Condition"
              value={condition}
              onChange={(e) => setCondition(e.target.value as EquipmentCondition)}
              options={[
                { value: 'excellent', label: 'Excellent' },
                { value: 'good', label: 'Good' },
                { value: 'fair', label: 'Fair' },
                { value: 'needs_repair', label: 'Needs Repair' },
              ]}
            />
          </div>
          <ClaySelect
            label="Operational Status"
            value={status}
            onChange={(e) => setStatus(e.target.value as EquipmentStatus)}
            options={[
              { value: 'available', label: 'Available' },
              { value: 'in_use', label: 'In Use' },
              { value: 'under_maintenance', label: 'Under Maintenance' },
              { value: 'out_of_service', label: 'Out of Service' },
            ]}
          />
          <div className="flex justify-end gap-3 pt-2">
            <ClayButton variant="secondary" onClick={() => setFormOpen(false)}>
              Cancel
            </ClayButton>
            <ClayButton type="submit">Save Equipment</ClayButton>
          </div>
        </form>
      </Modal>

      {/* Log Maintenance Modal */}
      <Modal
        open={Boolean(maintTarget)}
        onClose={() => setMaintTarget(null)}
        title={`Log Maintenance · ${maintTarget?.name || ''}`}
        size="sm"
      >
        <form onSubmit={handleSaveMaint} className="space-y-4">
          <ClaySelect
            label="Service Type"
            value={maintType}
            onChange={(e) => setMaintType(e.target.value as 'routine' | 'repair' | 'inspection')}
            options={[
              { value: 'routine', label: 'Routine' },
              { value: 'repair', label: 'Repair' },
              { value: 'inspection', label: 'Inspection' },
            ]}
          />
          <ClayInput label="Technician / Vendor" value={technician} onChange={(e) => setTechnician(e.target.value)} required />
          <ClayInput label={`Cost (${settings.currency})`} type="number" step="0.01" value={cost} onChange={(e) => setCost(e.target.value)} required />
          <ClaySelect
            label="Service Status"
            value={maintStatus}
            onChange={(e) => setMaintStatus(e.target.value as 'scheduled' | 'in_progress' | 'completed')}
            options={[
              { value: 'scheduled', label: 'Scheduled' },
              { value: 'in_progress', label: 'In Progress' },
              { value: 'completed', label: 'Completed' },
            ]}
          />
          <ClayInput label="Notes" value={maintNotes} onChange={(e) => setMaintNotes(e.target.value)} />
          <div className="flex justify-end gap-3">
            <ClayButton variant="secondary" onClick={() => setMaintTarget(null)}>
              Cancel
            </ClayButton>
            <ClayButton type="submit">Save Service Log</ClayButton>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={`Remove ${deleteTarget?.name || ''}?`}
        message="This removes the equipment record from inventory."
        confirmLabel="Remove"
        variant="danger"
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteEquipment(deleteTarget.id);
            showToast('Equipment removed', 'info');
          }
        }}
      />
    </div>
  );
}
