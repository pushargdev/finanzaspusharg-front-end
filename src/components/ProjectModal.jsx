import React, { useState, useEffect } from 'react';
import { X, Plus, FileText, Wrench } from 'lucide-react';
import confetti from 'canvas-confetti';
import { Dialog, Field } from './ui';
import { ars, usd } from '../lib/format';
import { fetchDolarByDate } from '../services/api';

const today = () => new Date().toISOString().slice(0, 10);

const CONTRACT_OPTIONS = [['Con Contrato / Firmado', 'Firmado'], ['En Revisión', 'En revisión']];
const FREQUENCIES = ['Mensual', 'Trimestral', 'Anual'];
const FREQ_MONTHS = { Mensual: 1, Trimestral: 3, Anual: 12 };

// Maintenance installments live in milestones; the name prefix is how we find them again.
// `currency` USD: priced in dollars, pesos follow the rate of the day they get paid. ARS: fixed pesos.
export const isMaintRow = (m) => (m?.name || '').startsWith('Mantenimiento · ');

const monthName = (iso) =>
  new Intl.DateTimeFormat('es-AR', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));

// `count` installments of `amount` in `currency`, the first due on `first` (YYYY-MM-DD), then every period.
// Day clamps to the month's end (31 Jan → 28 Feb).
export function maintenanceInstallments(first, frequency, amount, count, currency = 'USD') {
  const step = FREQ_MONTHS[frequency] || 1;
  const [y, mo, d] = first.split('-').map(Number);
  return Array.from({ length: count }, (_, i) => {
    const month = mo - 1 + step * i;
    const lastDay = new Date(Date.UTC(y, month + 1, 0)).getUTCDate();
    const date = new Date(Date.UTC(y, month, Math.min(d, lastDay))).toISOString().slice(0, 10);
    const key = currency === 'USD' ? 'amountUSD' : 'amountARS';
    return { name: `Mantenimiento · ${monthName(date)}`, [key]: String(amount), currency, date, status: 'Pendiente' };
  });
}

export default function ProjectModal({ isOpen, onClose, onAddProject, onUpdateProject, projectToEdit = null, rate: liveRate = 1280 }) {
  const isEditing = !!projectToEdit;

  const COMPONENT_PRESETS = ['Campus web', 'Desktop app', 'Landing', 'App móvil', 'API / Backend', 'Panel admin', 'E-commerce', 'Storage', 'Branding / UI'];

  const [name, setName] = useState('');
  const [clients, setClients] = useState([{ name: '', lastName: '' }]);
  const [budgetARS, setBudgetARS] = useState('');
  const [budgetUSD, setBudgetUSD] = useState('');
  const [deadline, setDeadline] = useState('2026-12-31');
  const [startDate, setStartDate] = useState(today());
  const [milestones, setMilestones] = useState([]);
  const [description, setDescription] = useState('');
  const [components, setComponents] = useState([]);
  const [componentInput, setComponentInput] = useState('');
  const [techTags, setTechTags] = useState([]);
  const [techInput, setTechInput] = useState('');
  const [contributions, setContributions] = useState([{ member: '', role: '', description: '' }]);

  // Maintenance & Contract fields
  const [hasContract, setHasContract] = useState(false);
  const [contractStatus, setContractStatus] = useState('Con Contrato / Firmado');
  const [hasMaintenance, setHasMaintenance] = useState(false);
  const [maintenancePercentage, setMaintenancePercentage] = useState('10');
  const [maintenanceFrequency, setMaintenanceFrequency] = useState('Mensual');
  // Asked before generating installments: first due date, dollars per installment, how many.
  const [feeFirstDate, setFeeFirstDate] = useState('');
  const [feeCurrency, setFeeCurrency] = useState('USD');
  const [feeCount, setFeeCount] = useState('');

  // Past date: use that day's historical rate; today/future: live rate.
  const [historicRate, setHistoricRate] = useState(null);
  const isHistoric = !!startDate && startDate < today();
  const rate = (isHistoric && historicRate) || liveRate;

  useEffect(() => {
    setHistoricRate(null);
    if (!isOpen || !isHistoric) return;
    let active = true;
    fetchDolarByDate(startDate)
      .then((d) => { if (active && d?.promedio) setHistoricRate(d.promedio); })
      .catch((err) => console.error('Error al obtener dólar histórico:', err));
    return () => { active = false; };
  }, [isOpen, startDate, isHistoric]);

  useEffect(() => {
    if (projectToEdit) {
      setName(projectToEdit.name || '');
      if (Array.isArray(projectToEdit.clients) && projectToEdit.clients.length > 0) {
        setClients(projectToEdit.clients);
      } else {
        setClients([{ name: projectToEdit.client || '', lastName: projectToEdit.clientLastName || '' }]);
      }
      setBudgetARS(projectToEdit.budgetARS || '');
      setBudgetUSD(projectToEdit.budgetUSD || '');
      setDeadline(
        typeof projectToEdit.deadline === 'string'
          ? projectToEdit.deadline.slice(0, 10)
          : projectToEdit.deadline
          ? new Date(projectToEdit.deadline).toISOString().slice(0, 10)
          : '2026-12-31'
      );
      setStartDate(projectToEdit.startDate ? String(projectToEdit.startDate).slice(0, 10) : today());
      setMilestones((projectToEdit.milestones || []).map((m) => ({ ...m, amountARS: m.amountARS || '', amountUSD: m.amountUSD || '', date: m.date ? String(m.date).slice(0, 10) : '' })));
      setDescription(projectToEdit.description || '');
      setComponents(projectToEdit.platforms || []);
      setTechTags(projectToEdit.technologies || []);
      if (Array.isArray(projectToEdit.contributions) && projectToEdit.contributions.length > 0) {
        setContributions(projectToEdit.contributions);
      } else {
        setContributions([{ member: '', role: '', description: '' }]);
      }

      setHasContract(!!projectToEdit.hasContract || projectToEdit.contractStatus === 'Con Contrato / Firmado');
      setContractStatus(projectToEdit.contractStatus || (projectToEdit.hasContract ? 'Con Contrato / Firmado' : 'Sin Contrato'));
      setHasMaintenance(!!projectToEdit.hasMaintenance);
      setMaintenancePercentage(String(projectToEdit.maintenancePercentage || '10'));
      setMaintenanceFrequency(projectToEdit.maintenanceFrequency || 'Mensual');
    } else {
      setName('');
      setClients([{ name: '', lastName: '' }]);
      setBudgetARS('');
      setBudgetUSD('');
      setDeadline('2026-12-31');
      setStartDate(today());
      setMilestones([]);
      setDescription('');
      setComponents([]);
      setTechTags([]);
      setContributions([{ member: '', role: '', description: '' }]);
      setHasContract(false);
      setContractStatus('Con Contrato / Firmado');
      setHasMaintenance(false);
      setMaintenancePercentage('10');
      setMaintenanceFrequency('Mensual');
    }
    setFeeFirstDate('');
    setFeeCurrency(projectToEdit?.milestones?.find(isMaintRow)?.currency || 'USD');
    setFeeCount('');
  }, [projectToEdit, isOpen]);

  const toggleComponent = (value) => {
    setComponents((prev) => (prev.includes(value) ? prev.filter((c) => c !== value) : [...prev, value]));
  };
  const addCustomComponent = () => {
    const v = componentInput.trim();
    if (v && !components.includes(v)) setComponents((prev) => [...prev, v]);
    setComponentInput('');
  };
  const addTechTag = () => {
    const v = techInput.trim().replace(/,$/, '');
    if (v && !techTags.includes(v)) setTechTags((prev) => [...prev, v]);
    setTechInput('');
  };
  const removeTechTag = (value) => setTechTags((prev) => prev.filter((t) => t !== value));

  const updateContribution = (index, field, value) => {
    setContributions((prev) => prev.map((c, i) => (i === index ? { ...c, [field]: value } : c)));
  };
  const addContribution = () => setContributions((prev) => [...prev, { member: '', role: '', description: '' }]);
  const removeContribution = (index) => setContributions((prev) => prev.filter((_, i) => i !== index));

  const updateClient = (index, field, value) => {
    setClients((prev) => prev.map((c, i) => (i === index ? { ...c, [field]: value } : c)));
  };
  const addClient = () => setClients((prev) => [...prev, { name: '', lastName: '' }]);
  const removeClient = (index) => setClients((prev) => prev.filter((_, i) => i !== index));

  const updateMilestone = (index, field, value) => {
    setMilestones((prev) => prev.map((m, i) => (i === index ? { ...m, [field]: value } : m)));
  };
  const addMilestone = () => setMilestones((prev) => [...prev, { name: '', amountARS: '', date: deadline, status: 'Pendiente' }]);
  const removeMilestone = (index) => setMilestones((prev) => prev.filter((_, i) => i !== index));

  // Helper to parse float percentages supporting both dot and comma
  const parsePct = (val) => parseFloat(String(val || 0).replace(',', '.')) || 0;

  // Dynamic calculated maintenance amounts
  const bARSNum = parseFloat(budgetARS) || (parseFloat(budgetUSD) * rate || 0);
  const bUSDNum = parseFloat(budgetUSD) || (parseFloat(budgetARS) / rate || 0);
  const maintPctNum = parsePct(maintenancePercentage);

  const calculatedMaintARS = hasMaintenance ? Math.round(bARSNum * (maintPctNum / 100)) : 0;
  const calculatedMaintUSD = hasMaintenance ? Math.round(bUSDNum * (maintPctNum / 100)) : 0;

  const defaultFeeCount = 12 / (FREQ_MONTHS[maintenanceFrequency] || 1);
  // Amount per installment always comes from the percentage, in the chosen currency.
  const feeAmount = feeCurrency === 'USD' ? calculatedMaintUSD : calculatedMaintARS;
  const feeCountNum = Math.min(120, Math.max(1, parseInt(feeCount, 10) || defaultFeeCount));
  const maintRows = milestones.filter(isMaintRow);

  // Replaces unpaid installments only: paid ones are history.
  const generateFees = () => {
    if (!feeFirstDate || feeAmount <= 0) return;
    const fees = maintenanceInstallments(feeFirstDate, maintenanceFrequency, feeAmount, feeCountNum, feeCurrency);
    setMilestones((prev) => [...prev.filter((m) => !isMaintRow(m) || m.status === 'Cobrado'), ...fees]);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const clientList = clients
      .map((c) => ({ name: c.name.trim(), lastName: c.lastName.trim() }))
      .filter((c) => c.name);

    if (!name || clientList.length === 0) return;

    const bARS = parseFloat(budgetARS) || (parseFloat(budgetUSD) * rate || 0);
    const bUSD = parseFloat(budgetUSD) || (parseFloat(budgetARS) / rate || 0);

    const pendingTech = techInput.trim().replace(/,$/, '');
    const techArr = pendingTech && !techTags.includes(pendingTech) ? [...techTags, pendingTech] : techTags;
    const pendingComp = componentInput.trim();
    const platformArr = pendingComp && !components.includes(pendingComp) ? [...components, pendingComp] : components;

    const category = platformArr.length === 0 ? 'General' : platformArr.length === 1 ? platformArr[0] : 'Varios';

    const contribArr = contributions
      .map((c) => ({ member: c.member.trim(), role: c.role.trim(), description: c.description.trim() }))
      .filter((c) => c.member);

    const milestoneArr = milestones
      .filter((m) => m.name.trim())
      .map((m) => {
        const base = { ...m, name: m.name.trim(), date: m.date || deadline };
        // Paid installments keep what was collected; pending ones are priced in USD, pesos at today's rate.
        if (isMaintRow(m) && m.currency === 'USD' && m.status !== 'Cobrado') {
          const amountUSD = Math.round((parseFloat(m.amountUSD) || 0) * 100) / 100;
          return { ...base, amountUSD, amountARS: Math.round(amountUSD * liveRate) };
        }
        if (isMaintRow(m) && m.status === 'Cobrado') return { ...base, amountARS: parseFloat(m.amountARS) || 0, amountUSD: parseFloat(m.amountUSD) || 0 };
        const amountARS = parseFloat(m.amountARS) || 0;
        return { ...base, amountARS, amountUSD: Math.round(amountARS / rate) };
      });

    const projPayload = {
      name,
      // Keep a client renamed from Clientes; otherwise follow the first contact.
      client:
        projectToEdit?.client && projectToEdit.client !== (projectToEdit.clients?.[0]?.name ?? projectToEdit.client)
          ? projectToEdit.client
          : clientList[0].name,
      clientLastName: clientList[0].lastName,
      clients: clientList,
      category,
      status: projectToEdit ? projectToEdit.status : 'En Curso',
      budgetARS: bARS,
      budgetUSD: Math.round(bUSD),
      startDate,
      deadline,
      description: description || 'Proyecto registrado en pushArg Finanzas.',
      technologies: techArr,
      platforms: platformArr,
      contributions: contribArr,
      hasContract,
      contractStatus: hasContract ? contractStatus : 'Sin Contrato',
      hasMaintenance,
      maintenancePercentage: maintPctNum,
      maintenanceAmountARS: calculatedMaintARS,
      maintenanceAmountUSD: calculatedMaintUSD,
      maintenanceFrequency,
      milestones: milestoneArr,
    };

    if (isEditing) {
      const updated = {
        ...projectToEdit,
        ...projPayload,
      };
      if (onUpdateProject) onUpdateProject(projectToEdit.id || projectToEdit._id, updated);
    } else {
      const newProj = {
        id: `proj-${Date.now()}`,
        ...projPayload,
        paidARS: 0,
        paidUSD: 0,
        teamCostARS: Math.round(bARS * 0.3),
        teamCostUSD: Math.round(bUSD * 0.3),
      };
      onAddProject(newProj);
      confetti({ particleCount: 70, spread: 70, origin: { y: 0.5 } });
    }

    onClose();
  };

  return (
    <Dialog open={isOpen} onClose={onClose} wide title={isEditing ? 'Editar proyecto' : 'Nuevo proyecto'}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-7">
        <Section title="Datos generales">
          <div className="grid gap-4 sm:grid-cols-[1fr_160px_160px]">
            <Field label="Nombre del proyecto">
              <input
                className="field"
                name="project-name"
                autoComplete="off"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: Campus virtual, Landing V2…"
              />
            </Field>
            <Field label="Fecha de inicio">
              <input className="field" type="date" name="start-date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </Field>
            <Field label="Entrega estimada">
              <input className="field" type="date" name="deadline" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            </Field>
          </div>

          <div>
            <span className="label">Clientes</span>
            <div className="flex flex-col gap-2">
              {clients.map((c, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    className="field min-w-0 flex-1"
                    aria-label={`Nombre o empresa del cliente ${i + 1}`}
                    autoComplete="off"
                    required={i === 0}
                    value={c.name}
                    onChange={(e) => updateClient(i, 'name', e.target.value)}
                    placeholder="Nombre o empresa…"
                  />
                  <input
                    className="field min-w-0 flex-1"
                    aria-label={`Apellido o razón social del cliente ${i + 1}`}
                    autoComplete="off"
                    value={c.lastName}
                    onChange={(e) => updateClient(i, 'lastName', e.target.value)}
                    placeholder="Apellido o razón social…"
                  />
                  {clients.length > 1 && (
                    <button type="button" className="btn btn-ghost btn-icon shrink-0" aria-label={`Quitar cliente ${i + 1}`} onClick={() => removeClient(i)}>
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button type="button" className="btn btn-ghost mt-1 h-8 px-2 text-accent-ink" onClick={addClient}>
              <Plus className="h-4 w-4" aria-hidden="true" /> Agregar otro cliente
            </button>
          </div>
        </Section>

        <Section title="Presupuesto" hint={`Si completás una sola moneda, la otra se calcula con el dólar ${isHistoric ? `del ${startDate.split('-').reverse().join('/')}` : 'de hoy'} a ${ars(rate)}.`}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="En pesos">
              <Affix prefix="$">
                <input
                  className="field num pl-8"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  name="budget-ars"
                  autoComplete="off"
                  value={budgetARS}
                  onChange={(e) => setBudgetARS(e.target.value)}
                  placeholder={budgetUSD ? String(Math.round(budgetUSD * rate)) : '3500000'}
                />
              </Affix>
            </Field>
            <Field label="En dólares">
              <Affix prefix="US$">
                <input
                  className="field num pl-12"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  name="budget-usd"
                  autoComplete="off"
                  value={budgetUSD}
                  onChange={(e) => setBudgetUSD(e.target.value)}
                  placeholder={budgetARS ? String(Math.round(budgetARS / rate)) : '2800'}
                />
              </Affix>
            </Field>
          </div>
        </Section>

        <Section title="Hitos de cobro" hint="Se marcan como cobrados solos cuando los cobros registrados cubren su monto, en orden de fecha.">
          <div className="flex flex-col gap-2">
            {milestones.map((m, i) => (
              <div key={m._id || i} className="flex flex-wrap gap-2 sm:flex-nowrap">
                <input
                  className="field min-w-0 flex-1"
                  aria-label={`Nombre del hito ${i + 1}`}
                  autoComplete="off"
                  value={m.name}
                  onChange={(e) => updateMilestone(i, 'name', e.target.value)}
                  placeholder="Ej: Anticipo 50%…"
                />
                {isMaintRow(m) && m.currency === 'USD' ? (
                  <Affix prefix="US$">
                    <input
                      className="field num w-40 pl-12"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="any"
                      aria-label={`Monto en dólares del hito ${i + 1}`}
                      autoComplete="off"
                      disabled={m.status === 'Cobrado'}
                      value={m.amountUSD}
                      onChange={(e) => updateMilestone(i, 'amountUSD', e.target.value)}
                      placeholder="0"
                    />
                  </Affix>
                ) : (
                  <Affix prefix="$">
                    <input
                      className="field num w-40 pl-8"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="any"
                      aria-label={`Monto en pesos del hito ${i + 1}`}
                      autoComplete="off"
                      value={m.amountARS}
                      onChange={(e) => updateMilestone(i, 'amountARS', e.target.value)}
                      placeholder="0"
                    />
                  </Affix>
                )}
                <input
                  className="field w-40"
                  type="date"
                  aria-label={`Vencimiento del hito ${i + 1}`}
                  value={m.date}
                  onChange={(e) => updateMilestone(i, 'date', e.target.value)}
                />
                <button type="button" className="btn btn-ghost btn-icon shrink-0" aria-label={`Quitar hito ${i + 1}`} onClick={() => removeMilestone(i)}>
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
          <button type="button" className="btn btn-ghost mt-1 h-8 self-start px-2 text-accent-ink" onClick={addMilestone}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Agregar hito
          </button>
        </Section>

        <Section title="Acuerdos">
          <div className="overflow-hidden rounded-xl border border-line">
            <Toggle
              icon={FileText}
              title="Contrato de servicio"
              description="Marcalo si hay un contrato firmado o en revisión."
              checked={hasContract}
              onChange={(on) => {
                setHasContract(on);
                if (on && contractStatus === 'Sin Contrato') setContractStatus('Con Contrato / Firmado');
              }}
            >
              <Segmented label="Estado del contrato" options={CONTRACT_OPTIONS} value={contractStatus} onChange={setContractStatus} />
            </Toggle>
            <Toggle
              icon={Wrench}
              title="Mantenimiento"
              description="Cobro recurrente, calculado como porcentaje del presupuesto."
              checked={hasMaintenance}
              onChange={setHasMaintenance}
              last
            >
              <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
                <Field label="Porcentaje">
                  <Affix suffix="%">
                    <input
                      className="field num pr-8"
                      type="number"
                      inputMode="decimal"
                      step="any"
                      min="0"
                      max="100"
                      name="maintenance-pct"
                      autoComplete="off"
                      value={maintenancePercentage}
                      onChange={(e) => setMaintenancePercentage(e.target.value)}
                    />
                  </Affix>
                </Field>
                <Segmented label="Frecuencia" options={FREQUENCIES.map((f) => [f, f])} value={maintenanceFrequency} onChange={setMaintenanceFrequency} />
              </div>
              <p className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-lg bg-bg px-3 py-2.5 text-[13px]">
                <span className="text-mute">Cobro {maintenanceFrequency.toLowerCase()}</span>
                <span>
                  <span className="num font-semibold text-ink">{feeCurrency === 'USD' ? usd(calculatedMaintUSD) : ars(calculatedMaintARS)}</span>
                  <span className="num ml-2 text-mute">≈ {feeCurrency === 'USD' ? ars(calculatedMaintARS) : usd(calculatedMaintUSD)}</span>
                </span>
              </p>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <Field label="Primer vencimiento">
                  <input className="field" type="date" name="fee-first-date" value={feeFirstDate} onChange={(e) => setFeeFirstDate(e.target.value)} />
                </Field>
                <Segmented label="Cobrar en" options={[['USD', 'Dólares'], ['ARS', 'Pesos']]} value={feeCurrency} onChange={setFeeCurrency} />
                <Field label="Cantidad de cuotas">
                  <input
                    className="field num"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max="120"
                    step="1"
                    name="fee-count"
                    autoComplete="off"
                    value={feeCount}
                    onChange={(e) => setFeeCount(e.target.value)}
                    placeholder={String(defaultFeeCount)}
                  />
                </Field>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-mute">
                <span>
                  {maintRows.length
                    ? `${maintRows.length} cuotas en Hitos de cobro. Editalas ahí.${feeCurrency === 'USD' ? ' Si pagan en pesos, se toma el dólar del día.' : ''}`
                    : 'Elegí el primer vencimiento para generar las cuotas.'}
                </span>
                <button type="button" className="btn h-8 px-3" disabled={!feeFirstDate || feeAmount <= 0} onClick={generateFees}>
                  {maintRows.length ? 'Volver a generar' : 'Generar cuotas'}
                </button>
              </div>
            </Toggle>
          </div>
        </Section>

        <Section title="Alcance">
          <div>
            <span className="label" id="components-label">
              Componentes
            </span>
            <div className="flex flex-wrap gap-1.5" role="group" aria-labelledby="components-label">
              {[...COMPONENT_PRESETS, ...components.filter((c) => !COMPONENT_PRESETS.includes(c))].map((c) => {
                const active = components.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleComponent(c)}
                    className={`h-8 rounded-full border px-3 text-[13px] transition-colors ${
                      active ? 'border-accent bg-accent-bg text-accent-ink' : 'border-line bg-raise text-soft hover:border-line4 hover:text-ink'
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex gap-2">
              <input
                className="field min-w-0 flex-1"
                aria-label="Otro componente"
                autoComplete="off"
                value={componentInput}
                onChange={(e) => setComponentInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustomComponent();
                  }
                }}
                placeholder="Otro componente…"
              />
              <button type="button" className="btn btn-icon shrink-0" aria-label="Agregar componente" onClick={addCustomComponent}>
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div>
            <label className="label" htmlFor="tech-input">
              Tecnologías <span className="opacity-70">· Enter o coma para agregar</span>
            </label>
            <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-lg border border-line3 bg-raise px-2 py-1.5 focus-within:border-accent-hi">
              {techTags.map((t) => (
                <span key={t} className="inline-flex h-7 items-center gap-1 rounded-md bg-hover pl-2 pr-1 text-[13px] text-soft">
                  {t}
                  <button type="button" className="rounded p-0.5 text-mute hover:text-ink" aria-label={`Quitar ${t}`} onClick={() => removeTechTag(t)}>
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </span>
              ))}
              <input
                id="tech-input"
                className="h-7 min-w-[140px] flex-1 bg-transparent px-1 text-sm text-ink placeholder:text-mute focus:outline-none"
                autoComplete="off"
                value={techInput}
                onChange={(e) => setTechInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ',') {
                    e.preventDefault();
                    addTechTag();
                  } else if (e.key === 'Backspace' && !techInput && techTags.length) {
                    removeTechTag(techTags[techTags.length - 1]);
                  }
                }}
                placeholder={techTags.length ? '' : 'React, Node, MongoDB…'}
              />
            </div>
          </div>

          <Field label="Descripción">
            <textarea
              className="field h-24 resize-y py-2"
              name="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Entregables, requerimientos, condiciones del contrato…"
            />
          </Field>
        </Section>

        <div className="sticky -bottom-5 -mx-5 -mb-5 flex justify-end gap-2 border-t border-line bg-panel px-5 py-4">
          <button type="button" className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-p">
            {isEditing ? 'Guardar cambios' : 'Crear proyecto'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

function Section({ title, hint, children }) {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h3 className="text-[13px] font-semibold text-ink">{title}</h3>
        {hint && <p className="mt-0.5 text-xs text-mute">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function Affix({ prefix, suffix, children }) {
  return (
    <span className="relative block">
      {prefix && <span className="num pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-mute">{prefix}</span>}
      {children}
      {suffix && <span className="num pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-mute">{suffix}</span>}
    </span>
  );
}

// One row of the "Acuerdos" card: the whole header row is the switch's hit target.
function Toggle({ icon: Icon, title, description, checked, onChange, last = false, children }) {
  return (
    <div className={last ? '' : 'border-b border-line'}>
      <label className="flex cursor-pointer items-center gap-3 px-4 py-3.5 transition-colors hover:bg-hover">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-raise text-mute">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-ink">{title}</span>
          <span className="block text-xs text-mute">{description}</span>
        </span>
        <input type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span
          aria-hidden="true"
          className="relative h-5 w-9 shrink-0 rounded-full bg-line3 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-accent peer-checked:after:translate-x-4 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus"
        />
      </label>
      {checked && <div className="border-t border-line bg-bg/40 px-4 py-4">{children}</div>}
    </div>
  );
}

function Segmented({ label, options, value, onChange }) {
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="inline-flex rounded-lg border border-line3 bg-raise p-0.5">
        {options.map(([v, text]) => (
          <label
            key={v}
            className={`cursor-pointer rounded-md px-3 py-1.5 text-[13px] transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus ${
              value === v ? 'bg-accent-bg text-accent-ink' : 'text-mute hover:text-ink'
            }`}
          >
            <input type="radio" className="sr-only" name={label} value={v} checked={value === v} onChange={() => onChange(v)} />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
