'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useMemo, useState } from 'react';
import {
  IPTU_PAYMENT_MODES,
  OWNER_REPORT_FREQUENCIES,
  PROPERTY_CATEGORY_LABELS,
  PROPERTY_CLOSETS,
  PROPERTY_CONDITION_LABELS,
  PROPERTY_FLOORING,
  PROPERTY_INFRASTRUCTURE,
  PROPERTY_LEISURE,
  PROPERTY_PORTALS,
  PROPERTY_PURPOSE_LABELS,
  PROPERTY_SERVICES,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
  PUBLISH_VALUE_MODES,
  STANDARD_LEVEL_LABELS,
  brlToCents,
  createPropertySchema,
} from '@imobia/shared';
import { ApiError, apiPatch, apiPost } from '../lib/api';
import { lookupCep } from '../lib/cep';
import {
  CheckboxGroup,
  Field,
  MoneyInput,
  Section,
  SelectInput,
  TextInput,
  Toggle,
} from './form-fields';

type TextState = Record<string, string>;
type FlagState = Record<string, boolean>;
type GroupState = {
  infrastructure: string[];
  services: string[];
  leisure: string[];
  closets: string[];
  flooring: string[];
  portals: string[];
};

export type PropertyFormInitial = {
  text?: Record<string, string>;
  flags?: Record<string, boolean>;
  groups?: Partial<GroupState>;
};

type PropertyFormProps = {
  mode?: 'create' | 'edit';
  propertyId?: string;
  initial?: PropertyFormInitial;
};

const enumOptions = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));
const listOptions = (list: readonly string[]) => list.map((v) => ({ value: v, label: v }));

const str = (s?: string) => (s && s.trim() ? s.trim() : undefined);
const intNum = (s?: string) => {
  if (!s || !s.trim()) return undefined;
  const n = Math.trunc(Number(s));
  return Number.isFinite(n) ? n : undefined;
};
const floatNum = (s?: string) => {
  if (!s || !s.trim()) return undefined;
  const n = Number(s.replace(',', '.'));
  return Number.isFinite(n) ? n : undefined;
};
const money = (s?: string) => (s && s.trim() ? (brlToCents(s) ?? undefined) : undefined);

/**
 * Campos visíveis conforme o tipo do imóvel — a "inteligência" do cadastro.
 * Ex.: terreno não tem cômodos/lazer; apartamento tem andar e condomínio;
 * comercial/galpão tem pé-direito mas não dormitórios.
 */
function visibilityFor(type?: string) {
  const t = type ?? '';
  const isLand = t === 'LAND';
  const isCommercial = t === 'COMMERCIAL_ROOM' || t === 'COMMERCIAL_BUILDING' || t === 'WAREHOUSE';
  const isApartment = t === 'APARTMENT';
  const isHouse = t === 'HOUSE' || t === 'CONDO_HOUSE' || t === 'FARM';
  return {
    rooms: !isLand && !isCommercial, // dormitórios, suítes, salas
    bathrooms: !isLand,
    parking: !isLand,
    floorNumber: isApartment, // andar do apartamento
    floorsCount: isHouse || t === 'COMMERCIAL_BUILDING', // nº de andares da edificação
    condoFee: isApartment || t === 'CONDO_HOUSE' || t === 'COMMERCIAL_ROOM',
    commonArea: isApartment || t === 'CONDO_HOUSE' || t === 'COMMERCIAL_BUILDING',
    ceilingHeight: isCommercial,
    amenities: !isLand, // grupos de lazer/armários/piso + toggles de conforto
    zoning: isLand || isCommercial,
    rural: t === 'FARM',
  };
}

type Vis = ReturnType<typeof visibilityFor>;

const STEPS = [
  { key: 'ident', title: 'Identificação' },
  { key: 'local', title: 'Localização' },
  { key: 'detalhes', title: 'Detalhes' },
  { key: 'valores', title: 'Valores' },
  { key: 'comodidades', title: 'Comodidades' },
  { key: 'publicacao', title: 'Publicação' },
] as const;

export function PropertyForm({ mode = 'create', propertyId, initial }: PropertyFormProps = {}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [t, setT] = useState<TextState>(
    initial?.text ?? { status: 'PROVISIONAL', state: 'PR', city: 'Londrina' },
  );
  const [flags, setFlags] = useState<FlagState>(initial?.flags ?? { useTitleOnSite: true });
  const [groups, setGroups] = useState<GroupState>({
    infrastructure: [],
    services: [],
    leisure: [],
    closets: [],
    flooring: [],
    portals: [],
    ...initial?.groups,
  });
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [cepStatus, setCepStatus] = useState<'idle' | 'loading' | 'ok' | 'notfound'>('idle');

  const vis = useMemo(() => visibilityFor(t.type), [t.type]);
  const text = (key: string) => (v: string) => setT((s) => ({ ...s, [key]: v }));
  const flag = (key: string) => (v: boolean) => setFlags((s) => ({ ...s, [key]: v }));
  const toggleGroup = (key: keyof GroupState) => (option: string) =>
    setGroups((s) => ({
      ...s,
      [key]: s[key].includes(option) ? s[key].filter((x) => x !== option) : [...s[key], option],
    }));

  async function handleCep(value: string) {
    setT((s) => ({ ...s, zipCode: value }));
    const digits = value.replace(/\D/g, '');
    if (digits.length !== 8) {
      setCepStatus('idle');
      return;
    }
    setCepStatus('loading');
    const result = await lookupCep(digits);
    if (!result) {
      setCepStatus('notfound');
      return;
    }
    setCepStatus('ok');
    setT((s) => ({
      ...s,
      address: result.address || s.address || '',
      neighborhood: result.neighborhood || s.neighborhood || '',
      city: result.city || s.city || '',
      state: result.state || s.state || '',
    }));
  }

  const cepHint =
    cepStatus === 'loading'
      ? 'Buscando endereço…'
      : cepStatus === 'ok'
        ? 'Endereço preenchido pelo CEP.'
        : cepStatus === 'notfound'
          ? 'CEP não encontrado — preencha manualmente.'
          : undefined;

  function buildPayload() {
    return {
      internalCode: str(t.internalCode),
      altReference: str(t.altReference),
      title: t.title ?? '',
      branch: str(t.branch),
      description: str(t.description),
      category: str(t.category),
      type: t.type,
      purpose: t.purpose,
      status: t.status || undefined,
      ownerName: str(t.ownerName),
      ownerEmail: str(t.ownerEmail),
      ownerPhone: str(t.ownerPhone),
      ownerMediaSource: str(t.ownerMediaSource),
      ownerReportFreq: str(t.ownerReportFreq),
      address: t.address ?? '',
      number: str(t.number),
      complement: str(t.complement),
      neighborhood: t.neighborhood ?? '',
      city: t.city ?? '',
      state: t.state ?? '',
      zipCode: t.zipCode ?? '',
      iptuPaymentMode: str(t.iptuPaymentMode),
      iptuYearCents: money(t.iptuYear),
      insuranceFireCents: money(t.insuranceFire),
      insuranceTenancyCents: money(t.insuranceTenancy),
      standard: str(t.standard),
      locationStandard: str(t.locationStandard),
      condition: str(t.condition),
      yearBuilt: intNum(t.yearBuilt),
      yearRenovated: intNum(t.yearRenovated),
      zoning: str(t.zoning),
      appraisedSaleCents: money(t.appraisedSale),
      appraisedRentCents: money(t.appraisedRent),
      totalAreaM2: floatNum(t.totalArea),
      usableAreaM2: floatNum(t.usableArea),
      commonAreaM2: floatNum(t.commonArea),
      privateAreaM2: floatNum(t.privateArea),
      solarPosition: str(t.solarPosition),
      ceilingHeight: str(t.ceilingHeight),
      floorsCount: intNum(t.floorsCount),
      floorNumber: intNum(t.floorNumber),
      bedrooms: intNum(t.bedrooms),
      bathrooms: intNum(t.bathrooms),
      suites: intNum(t.suites),
      livingRooms: intNum(t.livingRooms),
      parkingSpots: intNum(t.parkingSpots),
      parkingCovered: intNum(t.parkingCovered),
      parkingUncovered: intNum(t.parkingUncovered),
      salePriceCents: money(t.salePrice),
      rentPriceCents: money(t.rentPrice),
      condoFeeCents: money(t.condoFee),
      videoUrl: str(t.videoUrl),
      virtualTourUrl: str(t.virtualTourUrl),
      floorPlanUrl: str(t.floorPlanUrl),
      portalTitle: str(t.portalTitle),
      publishValueMode: str(t.publishValueMode),
      commercialCondition: str(t.commercialCondition),
      ...groups,
      ...flags,
    };
  }

  /** Validação leve por etapa para guiar o preenchimento antes de avançar. */
  function stepErrors(index: number): string[] {
    if (index === 0) {
      const e: string[] = [];
      if (!str(t.title)) e.push('Informe o título.');
      if (!t.type) e.push('Selecione o tipo.');
      if (!t.purpose) e.push('Selecione a pretensão.');
      return e;
    }
    if (index === 1) {
      const e: string[] = [];
      if (!str(t.address)) e.push('Informe o logradouro.');
      if (!str(t.neighborhood)) e.push('Informe o bairro.');
      if (!str(t.city)) e.push('Informe a cidade.');
      if (!str(t.state)) e.push('Informe o estado (UF).');
      if (!str(t.zipCode)) e.push('Informe o CEP.');
      return e;
    }
    return [];
  }

  function goNext() {
    const e = stepErrors(step);
    if (e.length) {
      setErrors(e);
      return;
    }
    setErrors([]);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function goTo(index: number) {
    // Só permite pular adiante se as etapas obrigatórias anteriores estiverem ok.
    if (index > step) {
      for (let i = step; i < index; i += 1) {
        const e = stepErrors(i);
        if (e.length) {
          setErrors(e);
          setStep(i);
          return;
        }
      }
    }
    setErrors([]);
    setStep(index);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors([]);
    const parsed = createPropertySchema.safeParse(buildPayload());
    if (!parsed.success) {
      setErrors(parsed.error.issues.map((i) => `${i.path.join('.') || 'campo'}: ${i.message}`));
      return;
    }
    setSaving(true);
    try {
      if (mode === 'edit' && propertyId) {
        await apiPatch(`/api/properties/${propertyId}`, parsed.data);
        router.push(`/app/imoveis/${propertyId}`);
      } else {
        await apiPost('/api/properties', parsed.data);
        router.push('/app/imoveis');
      }
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(
          err.issues?.length
            ? err.issues.map((i) => `${i.path || 'campo'}: ${i.message}`)
            : [err.message],
        );
      } else {
        setErrors(['Falha de conexão com o servidor.']);
      }
    } finally {
      setSaving(false);
    }
  }

  const isLast = step === STEPS.length - 1;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Stepper steps={STEPS} current={step} onSelect={goTo} />

      {errors.length > 0 && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-800">
          <p className="font-medium">Confira os campos abaixo:</p>
          <ul className="mt-1 list-disc pl-5">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      {step === 0 && <StepIdent t={t} text={text} />}
      {step === 1 && <StepLocal t={t} text={text} handleCep={handleCep} cepHint={cepHint} />}
      {step === 2 && <StepDetalhes t={t} text={text} flags={flags} flag={flag} vis={vis} />}
      {step === 3 && <StepValores t={t} text={text} vis={vis} />}
      {step === 4 && (
        <StepComodidades groups={groups} toggleGroup={toggleGroup} flags={flags} flag={flag} vis={vis} />
      )}
      {step === 5 && <StepPublicacao t={t} text={text} flags={flags} flag={flag} groups={groups} toggleGroup={toggleGroup} />}

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() =>
            step === 0
              ? router.push(mode === 'edit' && propertyId ? `/app/imoveis/${propertyId}` : '/app/imoveis')
              : setStep((s) => s - 1)
          }
          className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          {step === 0 ? 'Cancelar' : '← Voltar'}
        </button>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">
            Etapa {step + 1} de {STEPS.length}
          </span>
          {isLast ? (
            <button
              type="submit"
              disabled={saving}
              className="btn-glow rounded-lg bg-brand px-6 py-2.5 text-sm font-semibold text-brand-foreground disabled:opacity-60"
            >
              {saving ? 'Salvando…' : mode === 'edit' ? 'Salvar alterações' : 'Salvar imóvel'}
            </button>
          ) : (
            <button
              type="button"
              onClick={goNext}
              className="btn-glow rounded-lg bg-brand px-6 py-2.5 text-sm font-semibold text-brand-foreground"
            >
              Próximo →
            </button>
          )}
        </div>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Stepper
// ---------------------------------------------------------------------------

function Stepper({
  steps,
  current,
  onSelect,
}: {
  steps: readonly { key: string; title: string }[];
  current: number;
  onSelect: (i: number) => void;
}) {
  return (
    <ol className="flex flex-wrap gap-2">
      {steps.map((s, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={s.key}>
            <button
              type="button"
              onClick={() => onSelect(i)}
              className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition ${
                active
                  ? 'border-brand bg-brand text-brand-foreground'
                  : done
                    ? 'border-brand/30 bg-brand/5 text-brand'
                    : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
              }`}
            >
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                  active ? 'bg-white/20' : done ? 'bg-brand/15' : 'bg-slate-100'
                }`}
              >
                {done ? '✓' : i + 1}
              </span>
              <span className="hidden sm:inline">{s.title}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

// ---------------------------------------------------------------------------
// Etapas
// ---------------------------------------------------------------------------

type StepBase = { t: TextState; text: (k: string) => (v: string) => void };
type FlagProps = { flags: FlagState; flag: (k: string) => (v: boolean) => void };
type GroupProps = { groups: GroupState; toggleGroup: (k: keyof GroupState) => (o: string) => void };

function StepIdent({ t, text }: StepBase) {
  return (
    <Section title="Identificação" description="Tipo e pretensão definem os campos das próximas etapas.">
      <Field label="Título" required full>
        <TextInput value={t.title ?? ''} onChange={text('title')} placeholder="Ex.: Apartamento 3 quartos no Itaim" />
      </Field>
      <Field label="Tipo" required hint="Muda os campos do formulário (ex.: apartamento tem andar; terreno não tem cômodos).">
        <SelectInput value={t.type ?? ''} onChange={text('type')} options={enumOptions(PROPERTY_TYPE_LABELS)} />
      </Field>
      <Field label="Pretensão" required>
        <SelectInput value={t.purpose ?? ''} onChange={text('purpose')} options={enumOptions(PROPERTY_PURPOSE_LABELS)} />
      </Field>
      <Field label="Finalidade">
        <SelectInput value={t.category ?? ''} onChange={text('category')} options={enumOptions(PROPERTY_CATEGORY_LABELS)} />
      </Field>
      <Field label="Status">
        <SelectInput value={t.status ?? ''} onChange={text('status')} options={enumOptions(PROPERTY_STATUS_LABELS)} placeholder="Provisório" />
      </Field>
      <Field label="Código interno">
        <TextInput value={t.internalCode ?? ''} onChange={text('internalCode')} placeholder="AP-001" />
      </Field>
      <Field label="Filial / unidade">
        <TextInput value={t.branch ?? ''} onChange={text('branch')} />
      </Field>
    </Section>
  );
}

function StepLocal({
  t,
  text,
  handleCep,
  cepHint,
}: StepBase & { handleCep: (v: string) => void; cepHint?: string }) {
  return (
    <Section title="Localização" description="Comece pelo CEP — preenchemos o endereço automaticamente.">
      <Field label="CEP" required hint={cepHint}>
        <TextInput value={t.zipCode ?? ''} onChange={handleCep} placeholder="86000-000" />
      </Field>
      <Field label="Número">
        <TextInput value={t.number ?? ''} onChange={text('number')} />
      </Field>
      <Field label="Logradouro" required full>
        <TextInput value={t.address ?? ''} onChange={text('address')} placeholder="Rua, avenida…" />
      </Field>
      <Field label="Complemento">
        <TextInput value={t.complement ?? ''} onChange={text('complement')} />
      </Field>
      <Field label="Bairro" required>
        <TextInput value={t.neighborhood ?? ''} onChange={text('neighborhood')} />
      </Field>
      <Field label="Cidade" required>
        <TextInput value={t.city ?? ''} onChange={text('city')} />
      </Field>
      <Field label="Estado (UF)" required>
        <TextInput value={t.state ?? ''} onChange={text('state')} placeholder="PR" />
      </Field>
    </Section>
  );
}

function StepDetalhes({ t, text, flags, flag, vis }: StepBase & FlagProps & { vis: Vis }) {
  return (
    <>
      <Section title="Áreas" description="Metragens do imóvel.">
        <Field label="Área total (m²)">
          <TextInput type="number" value={t.totalArea ?? ''} onChange={text('totalArea')} />
        </Field>
        <Field label="Área útil (m²)">
          <TextInput type="number" value={t.usableArea ?? ''} onChange={text('usableArea')} />
        </Field>
        {vis.commonArea && (
          <Field label="Área comum (m²)">
            <TextInput type="number" value={t.commonArea ?? ''} onChange={text('commonArea')} />
          </Field>
        )}
        <Field label="Área privativa (m²)">
          <TextInput type="number" value={t.privateArea ?? ''} onChange={text('privateArea')} />
        </Field>
        {vis.ceilingHeight && (
          <Field label="Pé-direito">
            <TextInput value={t.ceilingHeight ?? ''} onChange={text('ceilingHeight')} placeholder="Ex.: 6m" />
          </Field>
        )}
        {vis.zoning && (
          <Field label="Zoneamento">
            <TextInput value={t.zoning ?? ''} onChange={text('zoning')} />
          </Field>
        )}
      </Section>

      {(vis.rooms || vis.bathrooms || vis.parking || vis.floorNumber || vis.floorsCount) && (
        <Section title="Cômodos e vagas" description="Ajustado ao tipo do imóvel.">
          {vis.rooms && (
            <>
              <Field label="Dormitórios">
                <TextInput type="number" value={t.bedrooms ?? ''} onChange={text('bedrooms')} />
              </Field>
              <Field label="Suítes">
                <TextInput type="number" value={t.suites ?? ''} onChange={text('suites')} />
              </Field>
              <Field label="Salas">
                <TextInput type="number" value={t.livingRooms ?? ''} onChange={text('livingRooms')} />
              </Field>
            </>
          )}
          {vis.bathrooms && (
            <Field label="Banheiros">
              <TextInput type="number" value={t.bathrooms ?? ''} onChange={text('bathrooms')} />
            </Field>
          )}
          {vis.parking && (
            <>
              <Field label="Vagas (total)">
                <TextInput type="number" value={t.parkingSpots ?? ''} onChange={text('parkingSpots')} />
              </Field>
              <Field label="Vagas cobertas">
                <TextInput type="number" value={t.parkingCovered ?? ''} onChange={text('parkingCovered')} />
              </Field>
            </>
          )}
          {vis.floorNumber && (
            <Field label="Andar">
              <TextInput type="number" value={t.floorNumber ?? ''} onChange={text('floorNumber')} />
            </Field>
          )}
          {vis.floorsCount && (
            <Field label="Nº de andares">
              <TextInput type="number" value={t.floorsCount ?? ''} onChange={text('floorsCount')} />
            </Field>
          )}
        </Section>
      )}

      <Section title="Características" description="Padrão, situação e histórico.">
        <Field label="Padrão">
          <SelectInput value={t.standard ?? ''} onChange={text('standard')} options={enumOptions(STANDARD_LEVEL_LABELS)} />
        </Field>
        <Field label="Situação">
          <SelectInput value={t.condition ?? ''} onChange={text('condition')} options={enumOptions(PROPERTY_CONDITION_LABELS)} />
        </Field>
        <Field label="Ano de construção">
          <TextInput type="number" value={t.yearBuilt ?? ''} onChange={text('yearBuilt')} />
        </Field>
        <Field label="Ano de reforma">
          <TextInput type="number" value={t.yearRenovated ?? ''} onChange={text('yearRenovated')} />
        </Field>
        <div className="grid grid-cols-2 gap-2 sm:col-span-2 md:grid-cols-3">
          <Toggle label="Exclusividade" checked={!!flags.isExclusive} onChange={flag('isExclusive')} />
          <Toggle label="Autorizado a comercializar" checked={!!flags.authorizedToSell} onChange={flag('authorizedToSell')} />
          <Toggle label="Aceita financiamento" checked={!!flags.acceptsFinancing} onChange={flag('acceptsFinancing')} />
        </div>
      </Section>
    </>
  );
}

function StepValores({ t, text, vis }: StepBase & { vis: Vis }) {
  return (
    <>
      <Section title="Valores" description="Preços do imóvel.">
        <Field label="Preço de venda">
          <MoneyInput value={t.salePrice ?? ''} onChange={text('salePrice')} />
        </Field>
        <Field label="Preço de locação">
          <MoneyInput value={t.rentPrice ?? ''} onChange={text('rentPrice')} />
        </Field>
        {vis.condoFee && (
          <Field label="Condomínio">
            <MoneyInput value={t.condoFee ?? ''} onChange={text('condoFee')} />
          </Field>
        )}
        <Field label="Valor de venda avaliado">
          <MoneyInput value={t.appraisedSale ?? ''} onChange={text('appraisedSale')} />
        </Field>
        <Field label="Valor de locação avaliado">
          <MoneyInput value={t.appraisedRent ?? ''} onChange={text('appraisedRent')} />
        </Field>
      </Section>

      <Section title="Impostos e seguros" description="IPTU/ITR e seguros.">
        <Field label="Condição IPTU/ITR">
          <SelectInput value={t.iptuPaymentMode ?? ''} onChange={text('iptuPaymentMode')} options={listOptions(IPTU_PAYMENT_MODES)} />
        </Field>
        <Field label="Valor IPTU/ITR">
          <MoneyInput value={t.iptuYear ?? ''} onChange={text('iptuYear')} />
        </Field>
        <Field label="Seguro incêndio">
          <MoneyInput value={t.insuranceFire ?? ''} onChange={text('insuranceFire')} />
        </Field>
        <Field label="Seguro fiança">
          <MoneyInput value={t.insuranceTenancy ?? ''} onChange={text('insuranceTenancy')} />
        </Field>
      </Section>
    </>
  );
}

function StepComodidades({
  groups,
  toggleGroup,
  flags,
  flag,
  vis,
}: GroupProps & FlagProps & { vis: Vis }) {
  if (!vis.amenities) {
    return (
      <Section title="Comodidades" description="Infraestrutura e conforto.">
        <p className="text-sm text-slate-500 sm:col-span-2">
          Este tipo de imóvel não usa comodidades detalhadas. Avance para a publicação.
        </p>
      </Section>
    );
  }
  return (
    <Section title="Comodidades" description="Marque o que o imóvel tem — e adicione o que faltar.">
      <Field label="Infraestrutura" full>
        <CheckboxGroup options={PROPERTY_INFRASTRUCTURE} selected={groups.infrastructure} onToggle={toggleGroup('infrastructure')} />
      </Field>
      <Field label="Serviços" full>
        <CheckboxGroup options={PROPERTY_SERVICES} selected={groups.services} onToggle={toggleGroup('services')} />
      </Field>
      <Field label="Lazer" full>
        <CheckboxGroup options={PROPERTY_LEISURE} selected={groups.leisure} onToggle={toggleGroup('leisure')} />
      </Field>
      <Field label="Armários" full>
        <CheckboxGroup options={PROPERTY_CLOSETS} selected={groups.closets} onToggle={toggleGroup('closets')} />
      </Field>
      <Field label="Piso" full>
        <CheckboxGroup options={PROPERTY_FLOORING} selected={groups.flooring} onToggle={toggleGroup('flooring')} />
      </Field>
      <div className="grid grid-cols-2 gap-2 sm:col-span-2 md:grid-cols-3">
        <Toggle label="Aceita pet" checked={!!flags.acceptsPets} onChange={flag('acceptsPets')} />
        <Toggle label="Mobiliado" checked={!!flags.isFurnished} onChange={flag('isFurnished')} />
        <Toggle label="Semi-mobiliado" checked={!!flags.isSemiFurnished} onChange={flag('isSemiFurnished')} />
        <Toggle label="Escritório" checked={!!flags.hasOffice} onChange={flag('hasOffice')} />
        <Toggle label="Sacada" checked={!!flags.hasSacada} onChange={flag('hasSacada')} />
        <Toggle label="Hidromassagem" checked={!!flags.hasJacuzzi} onChange={flag('hasJacuzzi')} />
        <Toggle label="Lavabo" checked={!!flags.hasLavabo} onChange={flag('hasLavabo')} />
        <Toggle label="Dormitório reversível" checked={!!flags.reversibleBedroom} onChange={flag('reversibleBedroom')} />
      </div>
    </Section>
  );
}

function StepPublicacao({
  t,
  text,
  flags,
  flag,
  groups,
  toggleGroup,
}: StepBase & FlagProps & GroupProps) {
  return (
    <>
      <Section title="Proprietário" description="Contato e origem da captação.">
        <Field label="Nome do proprietário">
          <TextInput value={t.ownerName ?? ''} onChange={text('ownerName')} />
        </Field>
        <Field label="Celular">
          <TextInput value={t.ownerPhone ?? ''} onChange={text('ownerPhone')} placeholder="(11) 99999-0000" />
        </Field>
        <Field label="E-mail">
          <TextInput type="email" value={t.ownerEmail ?? ''} onChange={text('ownerEmail')} />
        </Field>
        <Field label="Mídia de origem">
          <TextInput value={t.ownerMediaSource ?? ''} onChange={text('ownerMediaSource')} placeholder="Indicação, portal, site…" />
        </Field>
        <Field label="Enviar atividades ao proprietário">
          <SelectInput value={t.ownerReportFreq ?? ''} onChange={text('ownerReportFreq')} options={listOptions(OWNER_REPORT_FREQUENCIES)} />
        </Field>
      </Section>

      <Section title="Publicação" description="Anúncio no site, portais e descrição.">
        <Field label="Título para portais">
          <TextInput value={t.portalTitle ?? ''} onChange={text('portalTitle')} />
        </Field>
        <Field label="Publicar valor no site">
          <SelectInput value={t.publishValueMode ?? ''} onChange={text('publishValueMode')} options={listOptions(PUBLISH_VALUE_MODES)} />
        </Field>
        <Field label="Vídeo (YouTube)">
          <TextInput type="url" value={t.videoUrl ?? ''} onChange={text('videoUrl')} />
        </Field>
        <Field label="Tour virtual (URL)">
          <TextInput type="url" value={t.virtualTourUrl ?? ''} onChange={text('virtualTourUrl')} />
        </Field>
        <Field label="Descrição do site" full>
          <textarea
            value={t.description ?? ''}
            onChange={(e) => text('description')(e.target.value)}
            rows={4}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
        </Field>
        <div className="grid grid-cols-2 gap-2 sm:col-span-2 md:grid-cols-3">
          <Toggle label="Anunciar" checked={!!flags.published} onChange={flag('published')} />
          <Toggle label="Anunciar no meu site" checked={!!flags.publishOnSite} onChange={flag('publishOnSite')} />
          <Toggle label="Comunicar proprietário" checked={!!flags.notifyOwner} onChange={flag('notifyOwner')} />
          <Toggle label="Destaque" checked={!!flags.featured} onChange={flag('featured')} />
          <Toggle label="Super destaque" checked={!!flags.superFeatured} onChange={flag('superFeatured')} />
        </div>
        <Field label="Portais" full>
          <CheckboxGroup options={PROPERTY_PORTALS} selected={groups.portals} onToggle={toggleGroup('portals')} />
        </Field>
        <Field label="Condição comercial" full>
          <textarea
            value={t.commercialCondition ?? ''}
            onChange={(e) => text('commercialCondition')(e.target.value)}
            rows={3}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
        </Field>
      </Section>
    </>
  );
}
