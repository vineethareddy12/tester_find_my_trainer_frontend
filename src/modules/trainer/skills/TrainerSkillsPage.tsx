import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  DataTableColumn,
  Input,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
  Textarea,
} from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { ApiSuccessResponse } from '../../../shared/types/api.types';

interface CatalogSkill {
  id: string;
  name: string;
  categoryName: string;
}

interface TrainerSkillRow {
  id: string;
  skillId: string;
  skillName: string;
  categoryName: string;
  proficiencyLevel: string;
  yearsExperience: number;
  description: string | null;
  demoStatus: string | null;
}

export const TrainerSkillsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TrainerSkillRow | null>(null);
  const [skillId, setSkillId] = useState('');
  const [proficiency, setProficiency] = useState('INTERMEDIATE');
  const [yearsExp, setYearsExp] = useState('1');
  const [description, setDescription] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<TrainerSkillRow | null>(null);

  const catalogQuery = useQuery({
    queryKey: ['public', 'skills'],
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<CatalogSkill[]>>('/skills');
      return res.data.data;
    },
  });

  const skillsQuery = useQuery({
    queryKey: ['trainer', 'skills'],
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<TrainerSkillRow[]>>('/trainer/skills');
      return res.data.data;
    },
  });

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['trainer', 'skills'] }),
      queryClient.invalidateQueries({ queryKey: ['trainer', 'demos'] }),
      queryClient.invalidateQueries({ queryKey: ['trainer', 'dashboard'] }),
    ]);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (editing) {
        const res = await apiClient.patch(`/trainer/skills/${editing.id}`, {
          proficiencyLevel: proficiency,
          yearsExperience: Number(yearsExp),
          description: description || null,
        });
        return res.data;
      }
      const res = await apiClient.post('/trainer/skills', {
        skillId,
        proficiencyLevel: proficiency,
        yearsExperience: Number(yearsExp),
        description: description || null,
      });
      return res.data;
    },
    onSuccess: () => {
      showToast(editing ? 'Skill updated' : 'Skill added', 'success');
      setModalOpen(false);
      refresh();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/trainer/skills/${id}`),
    onSuccess: () => {
      showToast('Skill removed', 'success');
      setDeleteTarget(null);
      refresh();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const columns: DataTableColumn<TrainerSkillRow>[] = [
    {
      key: 'skill',
      header: 'Skill',
      render: (r) => (
        <div>
          <p className="font-semibold text-brand-text">{r.skillName}</p>
          <p className="text-xs text-brand-muted">{r.categoryName}</p>
        </div>
      ),
    },
    { key: 'level', header: 'Proficiency', render: (r) => <Badge>{r.proficiencyLevel}</Badge> },
    {
      key: 'exp',
      header: 'Experience',
      render: (r) => <span className="tabular-nums text-sm">{r.yearsExperience} yrs</span>,
    },
    {
      key: 'demo',
      header: 'Demo Video Status',
      render: (r) =>
        r.demoStatus ? (
          <StatusBadge status={r.demoStatus} />
        ) : (
          <Badge variant="warning">Demo Required</Badge>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Skills"
        description="Add technologies you teach. Each advertised skill requires its own approved demo video."
        breadcrumbs={[{ label: 'Trainer', to: '/trainer/dashboard' }, { label: 'My Skills' }]}
        actions={
          <Button
            icon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setEditing(null);
              setSkillId(catalogQuery.data?.[0]?.id || '');
              setProficiency('INTERMEDIATE');
              setYearsExp('2');
              setDescription('');
              setModalOpen(true);
            }}
          >
            Add Skill
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={skillsQuery.data ?? []}
        rowKey={(r) => r.id}
        loading={skillsQuery.isLoading}
        error={skillsQuery.error ? getApiErrorMessage(skillsQuery.error) : null}
        onRetry={() => skillsQuery.refetch()}
        emptyTitle="No skills added yet"
        emptyDescription="Add your core technical skills, then upload a demo video for each."
        rowActions={(row) => (
          <>
            <Button
              size="sm"
              variant="outline"
              icon={<Edit2 className="h-3.5 w-3.5" />}
              onClick={() => {
                setEditing(row);
                setSkillId(row.skillId);
                setProficiency(row.proficiencyLevel);
                setYearsExp(String(row.yearsExperience));
                setDescription(row.description || '');
                setModalOpen(true);
              }}
            >
              Edit
            </Button>
            <Button
              size="sm"
              variant="ghost"
              icon={<Trash2 className="h-3.5 w-3.5 text-[#B91C1C]" />}
              onClick={() => setDeleteTarget(row)}
            >
              Remove
            </Button>
          </>
        )}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.skillName}` : 'Add Skill'}
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button
              onClick={() => saveMutation.mutate()}
              loading={saveMutation.isPending}
              disabled={!editing && !skillId}
              className="w-full sm:w-auto"
            >
              Save Skill
            </Button>
          </>
        }
      >
        <div className="space-y-4 pt-1">
          {!editing && (
            <Select
              label="Technology / Skill"
              required
              value={skillId}
              onChange={(e) => setSkillId(e.target.value)}
              options={(catalogQuery.data ?? []).map((s) => ({
                label: `${s.name} (${s.categoryName})`,
                value: s.id,
              }))}
            />
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Proficiency Level"
              required
              value={proficiency}
              onChange={(e) => setProficiency(e.target.value)}
              options={[
                { label: 'Beginner', value: 'BEGINNER' },
                { label: 'Intermediate', value: 'INTERMEDIATE' },
                { label: 'Advanced', value: 'ADVANCED' },
                { label: 'Expert', value: 'EXPERT' },
              ]}
            />
            <Input
              label="Years of Experience"
              type="number"
              min="0"
              step="0.5"
              required
              value={yearsExp}
              onChange={(e) => setYearsExp(e.target.value)}
            />
          </div>
          <Textarea
            label="Skill Description"
            placeholder="Topics you cover, hands-on projects, and target audience..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        loading={deleteMutation.isPending}
        variant="danger"
        title="Remove Skill"
        message={`Remove "${deleteTarget?.skillName}" and its associated demo videos?`}
      />
    </div>
  );
};
