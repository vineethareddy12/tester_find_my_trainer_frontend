import React, { useState } from 'react';
import { ArrowRight, BookOpen, Pencil, Plus, Settings2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  Drawer,
  Input,
  Select,
  Switch,
  Textarea,
} from '../../../shared/components';

export interface PlatformSetting {
  id: string;
  key: string;
  value: { enabled?: boolean } & Record<string, unknown>;
  description: string | null;
  updatedAt: string;
}

type PolicyMode = 'toggle' | 'simple_value' | 'advanced_json';

const KNOWN_POLICY_META: Record<
  string,
  { title: string; category: string; summary: string }
> = {
  'booking.require_applicant_replacement_approval': {
    title: 'Applicant Approval for Trainer Replacement',
    category: 'Booking Rules',
    summary:
      'Require the learner or corporate applicant to approve before Admin confirms a booking with an alternative trainer.',
  },
  'trainer.require_approved_demo_to_publish': {
    title: 'Require Approved Demo Video Before Publishing',
    category: 'Trainer Onboarding',
    summary:
      'Trainers must have at least one admin-approved skill demo video before their profile can go live in search.',
  },
};

function formatPolicyTitle(key: string): string {
  const known = KNOWN_POLICY_META[key];
  if (known) return known.title;
  return key
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function getPolicyCategory(key: string): string {
  const known = KNOWN_POLICY_META[key];
  if (known) return known.category;
  const prefix = key.split('.')[0]?.toLowerCase() ?? 'general';
  if (prefix === 'booking') return 'Booking Rules';
  if (prefix === 'trainer') return 'Trainer Policy';
  if (prefix === 'training') return 'Training Policy';
  if (prefix === 'applicant') return 'Applicant Policy';
  return 'Platform Policy';
}

export interface PlatformPoliciesSectionProps {
  settings: PlatformSetting[];
  isSaving: boolean;
  onSaveSetting: (payload: {
    key: string;
    value: Record<string, unknown>;
    description?: string | null;
  }) => Promise<unknown> | void;
}

export const PlatformPoliciesSection: React.FC<PlatformPoliciesSectionProps> = ({
  settings,
  isSaving,
  onSaveSetting,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isNew, setIsNew] = useState(false);
  const [policyMode, setPolicyMode] = useState<PolicyMode>('toggle');
  const [keyInput, setKeyInput] = useState('');
  const [descInput, setDescInput] = useState('');
  const [enabledInput, setEnabledInput] = useState(true);
  const [simpleLabelInput, setSimpleLabelInput] = useState('value');
  const [simpleValueInput, setSimpleValueInput] = useState('');
  const [jsonInput, setJsonInput] = useState('{\n  "enabled": true\n}');
  const [formError, setFormError] = useState<string | null>(null);

  // Training modes, batch sizes, and pricing belong in Training Management (single source of truth).
  const governanceSettings = settings.filter((s) => s.key !== 'training.configuration');

  const openDrawer = (setting?: PlatformSetting) => {
    setFormError(null);
    if (!setting) {
      setIsNew(true);
      setPolicyMode('toggle');
      setKeyInput('');
      setDescInput('');
      setEnabledInput(true);
      setSimpleLabelInput('limit');
      setSimpleValueInput('');
      setJsonInput('{\n  "enabled": true\n}');
      setDrawerOpen(true);
      return;
    }

    setIsNew(false);
    setKeyInput(setting.key);
    setDescInput(setting.description ?? KNOWN_POLICY_META[setting.key]?.summary ?? '');

    if (typeof setting.value?.enabled === 'boolean' && Object.keys(setting.value).length <= 1) {
      setPolicyMode('toggle');
      setEnabledInput(Boolean(setting.value.enabled));
    } else {
      const entries = Object.entries(setting.value ?? {});
      if (
        entries.length === 1 &&
        (typeof entries[0][1] === 'string' || typeof entries[0][1] === 'number')
      ) {
        setPolicyMode('simple_value');
        setSimpleLabelInput(entries[0][0]);
        setSimpleValueInput(String(entries[0][1]));
      } else {
        setPolicyMode('advanced_json');
        setJsonInput(JSON.stringify(setting.value ?? {}, null, 2));
      }
    }
    setDrawerOpen(true);
  };

  const handleSaveDrawer = async () => {
    const trimmedKey = keyInput.trim();
    if (trimmedKey.length < 2) {
      setFormError('Please enter a policy key (e.g., booking.max_reschedules).');
      return;
    }

    let nextValue: Record<string, unknown>;
    if (policyMode === 'toggle') {
      nextValue = { enabled: enabledInput };
    } else if (policyMode === 'simple_value') {
      const propName = simpleLabelInput.trim() || 'value';
      const trimmedVal = simpleValueInput.trim();
      if (!trimmedVal) {
        setFormError('Please enter a rule value.');
        return;
      }
      const numeric = Number(trimmedVal);
      nextValue = {
        [propName]: !Number.isNaN(numeric) && trimmedVal !== '' ? numeric : trimmedVal,
      };
    } else {
      try {
        const parsed = JSON.parse(jsonInput);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          setFormError('Custom configuration must be a valid JSON object.');
          return;
        }
        nextValue = parsed as Record<string, unknown>;
      } catch {
        setFormError('Invalid JSON syntax — please check quotes, commas, and braces.');
        return;
      }
    }

    setFormError(null);
    await onSaveSetting({
      key: trimmedKey,
      value: nextValue,
      description: descInput.trim() || undefined,
    });
    setDrawerOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-brand-muted">
          Turn platform governance rules on or off, or add custom operational policies.
        </p>
        <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => openDrawer()}>
          Add Platform Policy
        </Button>
      </div>

      <div className="space-y-4">
        {governanceSettings.map((setting) => {
          const title = formatPolicyTitle(setting.key);
          const category = getPolicyCategory(setting.key);
          const summary =
            setting.description ||
            KNOWN_POLICY_META[setting.key]?.summary ||
            'Custom platform governance rule.';
          const isToggleOnly = typeof setting.value?.enabled === 'boolean';

          if (isToggleOnly) {
            const enabled = Boolean(setting.value?.enabled);
            return (
              <div
                key={setting.id}
                className="rounded-card border border-brand-border bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="brand">{category}</Badge>
                    <Badge variant={enabled ? 'success' : 'neutral'}>
                      {enabled ? 'Enabled' : 'Disabled'}
                    </Badge>
                  </div>
                  <Switch
                    label={title}
                    description={summary}
                    checked={enabled}
                    disabled={isSaving}
                    onChange={(checked) =>
                      onSaveSetting({
                        key: setting.key,
                        value: { ...setting.value, enabled: checked },
                        description: setting.description,
                      })
                    }
                  />
                  <p className="text-[11px] text-brand-muted font-mono">Key: {setting.key}</p>
                </div>
                <div className="shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    icon={<Pencil className="h-3.5 w-3.5" />}
                    onClick={() => openDrawer(setting)}
                  >
                    Edit Details
                  </Button>
                </div>
              </div>
            );
          }

          const entries = Object.entries(setting.value ?? {});
          return (
            <div
              key={setting.id}
              className="rounded-card border border-brand-border bg-white p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
            >
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="brand">{category}</Badge>
                  <span className="text-[11px] text-brand-muted font-mono">{setting.key}</span>
                </div>
                <p className="text-sm font-semibold text-brand-text">{title}</p>
                <p className="text-xs text-brand-muted">{summary}</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {entries.map(([k, v]) => (
                    <div
                      key={k}
                      className="inline-flex items-center gap-1.5 rounded-control border border-brand-border bg-brand-light/40 px-2.5 py-1 text-xs"
                    >
                      <span className="font-medium text-brand-muted">{k}:</span>
                      <span className="font-semibold text-brand-text">
                        {typeof v === 'object' ? JSON.stringify(v) : String(v)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                icon={<Settings2 className="h-3.5 w-3.5" />}
                onClick={() => openDrawer(setting)}
                className="shrink-0"
              >
                Edit Policy
              </Button>
            </div>
          );
        })}

        {/* Single link card pointing to Training Management so config isn't duplicated here */}
        <div className="rounded-card border border-brand-border bg-[#FBF9F9] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control border border-brand-border bg-white text-brand-primary">
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-brand-text">
                Delivery Modes, Batch Sizes &amp; Pricing Rules
              </p>
              <p className="text-xs text-brand-muted">
                Managed directly inside Training Management so there is only one place to update
                modes, platforms, formats, and currencies.
              </p>
            </div>
          </div>
          <Link to="/admin/training?tab=modes" className="shrink-0">
            <Button size="sm" variant="outline" icon={<ArrowRight className="h-3.5 w-3.5" />}>
              Open Training Management
            </Button>
          </Link>
        </div>
      </div>

      {/* Friendly Policy Editor / Creator Drawer */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={
          isNew
            ? 'Add Platform Policy'
            : `Edit Policy: ${formatPolicyTitle(keyInput)}`
        }
        subtitle="Changes take effect immediately across the platform and are recorded in the Audit Trail."
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button loading={isSaving} onClick={() => void handleSaveDrawer()}>
              Save Policy
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          {formError && (
            <div className="rounded-control border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {formError}
            </div>
          )}

          <Input
            label="Policy Identifier Key"
            required
            disabled={!isNew}
            value={keyInput}
            onChange={(e) => {
              setKeyInput(e.target.value);
              setFormError(null);
            }}
            placeholder="e.g., booking.max_reschedules"
            helperText={
              isNew
                ? 'Use lowercase words separated by dots (for example: booking.allow_weekend_slots).'
                : `Display Name: ${formatPolicyTitle(keyInput)}`
            }
          />

          <Textarea
            label="Plain-English Description"
            value={descInput}
            onChange={(e) => setDescInput(e.target.value)}
            placeholder="Describe what this rule controls so other admins can easily understand it..."
            rows={2}
          />

          {isNew && (
            <Select
              label="Policy Type"
              value={policyMode}
              onChange={(e) => setPolicyMode(e.target.value as PolicyMode)}
              options={[
                { label: 'On / Off Policy Switch (Recommended)', value: 'toggle' },
                { label: 'Single Number or Text Rule', value: 'simple_value' },
                { label: 'Advanced Custom JSON', value: 'advanced_json' },
              ]}
            />
          )}

          {policyMode === 'toggle' && (
            <div className="rounded-control border border-brand-border bg-brand-light/30 p-4">
              <Switch
                label="Policy Status"
                description={
                  enabledInput
                    ? 'Active — platform enforces this rule automatically.'
                    : 'Turned off — rule enforcement is currently paused.'
                }
                checked={enabledInput}
                onChange={setEnabledInput}
              />
            </div>
          )}

          {policyMode === 'simple_value' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-control border border-brand-border bg-brand-light/20 p-4">
              <Input
                label="Rule Field Name"
                value={simpleLabelInput}
                onChange={(e) => setSimpleLabelInput(e.target.value)}
                placeholder="e.g., maxDays"
              />
              <Input
                label="Rule Value"
                required
                value={simpleValueInput}
                onChange={(e) => setSimpleValueInput(e.target.value)}
                placeholder="e.g., 7"
              />
            </div>
          )}

          {policyMode === 'advanced_json' && (
            <Textarea
              label="Custom Configuration (JSON Object)"
              required
              value={jsonInput}
              onChange={(e) => {
                setJsonInput(e.target.value);
                setFormError(null);
              }}
              rows={8}
              helperText="Use valid JSON object syntax only for custom nested policies."
            />
          )}
        </div>
      </Drawer>
    </div>
  );
};
