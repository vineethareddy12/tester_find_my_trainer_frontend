import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Edit2, FolderPlus, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  DataTableColumn,
  Input,
  Modal,
  PageHeader,
  SearchBar,
  Select,
  StatusBadge,
  Tabs,
  Textarea,
} from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { ApiSuccessResponse } from '../../../shared/types/api.types';

interface SkillCategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  skillsCount?: number;
}

interface SkillRow {
  id: string;
  categoryId: string;
  categoryName: string;
  categoryIsActive: boolean;
  name: string;
  slug: string;
  isActive: boolean;
}

export const AdminSkillsPage: React.FC = () => {
  const [tab, setTab] = useState('skills');
  const [skillSearch, setSkillSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);

  // Category modal & delete state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<SkillCategoryRow | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [deleteCatTarget, setDeleteCatTarget] = useState<SkillCategoryRow | null>(null);

  // Skill modal & delete state
  const [skillModalOpen, setSkillModalOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<SkillRow | null>(null);
  const [skillName, setSkillName] = useState('');
  const [skillCategoryId, setSkillCategoryId] = useState('');
  const [deleteSkillTarget, setDeleteSkillTarget] = useState<SkillRow | null>(null);

  const categoriesQuery = useQuery({
    queryKey: ['admin', 'skills', 'categories'],
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<SkillCategoryRow[]>>('/admin/skills/categories');
      return res.data.data;
    },
  });

  const skillsQuery = useQuery({
    queryKey: ['admin', 'skills', 'list'],
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<SkillRow[]>>('/admin/skills');
      return res.data.data;
    },
  });

  const filteredSkills = useMemo(() => {
    const q = skillSearch.trim().toLowerCase();
    return (skillsQuery.data ?? []).filter((s) => {
      const matchesCat = categoryFilter === 'ALL' || s.categoryId === categoryFilter;
      const matchesSearch =
        !q || s.name.toLowerCase().includes(q) || s.categoryName.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [skillsQuery.data, skillSearch, categoryFilter]);

  const activeCategories = useMemo(
    () => (categoriesQuery.data ?? []).filter((c) => c.isActive),
    [categoriesQuery.data],
  );

  const refreshAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin', 'skills'] }),
      queryClient.invalidateQueries({ queryKey: ['public', 'skills'] }),
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] }),
    ]);
  };

  const saveCategoryMutation = useMutation({
    mutationFn: async () => {
      if (editingCat) {
        const res = await apiClient.patch(`/admin/skills/categories/${editingCat.id}`, {
          name: catName,
          description: catDesc || null,
        });
        return res.data;
      }
      const res = await apiClient.post('/admin/skills/categories', {
        name: catName,
        description: catDesc || undefined,
      });
      return res.data;
    },
    onSuccess: () => {
      showToast(editingCat ? 'Category updated' : 'Category created', 'success');
      setCatModalOpen(false);
      refreshAll();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const toggleCategoryMutation = useMutation({
    mutationFn: (cat: SkillCategoryRow) =>
      apiClient.patch(`/admin/skills/categories/${cat.id}`, { isActive: !cat.isActive }),
    onSuccess: (_res, cat) => {
      showToast(
        cat.isActive
          ? 'Category and its skills deactivated'
          : 'Category and its skills activated',
        'success',
      );
      refreshAll();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/admin/skills/categories/${id}`),
    onSuccess: () => {
      showToast('Category deleted', 'success');
      setDeleteCatTarget(null);
      refreshAll();
    },
    onError: (err) => {
      setDeleteCatTarget(null);
      showToast(getApiErrorMessage(err), 'error');
    },
  });

  const saveSkillMutation = useMutation({
    mutationFn: async () => {
      if (editingSkill) {
        const res = await apiClient.patch(`/admin/skills/${editingSkill.id}`, {
          name: skillName,
          categoryId: skillCategoryId,
        });
        return res.data;
      }
      const res = await apiClient.post('/admin/skills', {
        name: skillName,
        categoryId: skillCategoryId,
      });
      return res.data;
    },
    onSuccess: () => {
      showToast(editingSkill ? 'Skill updated' : 'Skill added', 'success');
      setSkillModalOpen(false);
      refreshAll();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const toggleSkillMutation = useMutation({
    mutationFn: (skill: SkillRow) =>
      apiClient.patch(`/admin/skills/${skill.id}`, { isActive: !skill.isActive }),
    onSuccess: (_res, skill) => {
      showToast(skill.isActive ? 'Skill deactivated' : 'Skill activated', 'success');
      refreshAll();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const deleteSkillMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/admin/skills/${id}`),
    onSuccess: (res) => {
      showToast(res.data?.message || 'Skill removed', 'success');
      setDeleteSkillTarget(null);
      refreshAll();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const skillColumns: DataTableColumn<SkillRow>[] = [
    { key: 'name', header: 'Technology / Skill', render: (r) => <span className="font-medium">{r.name}</span> },
    {
      key: 'category',
      header: 'Category',
      render: (r) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant={r.categoryIsActive ? 'brand' : 'neutral'}>{r.categoryName}</Badge>
          {!r.categoryIsActive && <span className="text-[11px] text-brand-muted">(Category Inactive)</span>}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge status={r.isActive ? 'ACTIVE' : 'INACTIVE'} />,
    },
  ];

  const categoryColumns: DataTableColumn<SkillCategoryRow>[] = [
    {
      key: 'name',
      header: 'Category',
      render: (r) => (
        <div>
          <p className="font-medium">{r.name}</p>
          {r.description && <p className="text-xs text-brand-muted">{r.description}</p>}
        </div>
      ),
    },
    {
      key: 'count',
      header: 'Skills',
      render: (r) => <span className="tabular-nums font-medium">{r.skillsCount ?? 0}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge status={r.isActive ? 'ACTIVE' : 'INACTIVE'} />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Skills & Categories"
        description="Manage approved skill categories and technologies available for trainer onboarding."
        breadcrumbs={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Skills & Categories' }]}
        actions={
          <div className="flex flex-col sm:flex-row gap-2">
            <Link to="/admin/dashboard">
              <Button variant="outline" className="w-full sm:w-auto" icon={<ArrowLeft className="h-4 w-4" />}>
                Back to Dashboard
              </Button>
            </Link>
            <Button
              variant="secondary"
              icon={<FolderPlus className="h-4 w-4" />}
              onClick={() => {
                setEditingCat(null);
                setCatName('');
                setCatDesc('');
                setCatModalOpen(true);
              }}
            >
              Add Category
            </Button>
            <Button
              icon={<Plus className="h-4 w-4" />}
              disabled={activeCategories.length === 0}
              onClick={() => {
                setEditingSkill(null);
                setSkillName('');
                setSkillCategoryId(activeCategories[0]?.id || '');
                setSkillModalOpen(true);
              }}
            >
              Add Skill
            </Button>
          </div>
        }
      />

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: 'skills', label: 'Technologies / Skills', count: skillsQuery.data?.length },
          { value: 'categories', label: 'Skill Categories', count: categoriesQuery.data?.length },
        ]}
      />

      {tab === 'skills' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl">
            <SearchBar
              value={skillSearch}
              onChange={setSkillSearch}
              placeholder="Search skills or category..."
            />
            <Select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              options={[
                { label: 'All Categories', value: 'ALL' },
                ...(categoriesQuery.data ?? []).map((c) => ({
                  label: `${c.name}${c.isActive ? '' : ' (Inactive)'}`,
                  value: c.id,
                })),
              ]}
            />
          </div>

          <DataTable
            columns={skillColumns}
            rows={filteredSkills}
            rowKey={(r) => r.id}
            loading={skillsQuery.isLoading}
            error={skillsQuery.error ? getApiErrorMessage(skillsQuery.error) : null}
            onRetry={() => skillsQuery.refetch()}
            rowActions={(row) => (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  icon={<Edit2 className="h-3.5 w-3.5" />}
                  onClick={() => {
                    setEditingSkill(row);
                    setSkillName(row.name);
                    setSkillCategoryId(row.categoryId);
                    setSkillModalOpen(true);
                  }}
                >
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={toggleSkillMutation.isPending}
                  onClick={() => toggleSkillMutation.mutate(row)}
                >
                  {row.isActive ? 'Deactivate' : 'Activate'}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<Trash2 className="h-3.5 w-3.5 text-[#B91C1C]" />}
                  onClick={() => setDeleteSkillTarget(row)}
                >
                  Remove
                </Button>
              </>
            )}
          />
        </div>
      ) : (
        <DataTable
          columns={categoryColumns}
          rows={categoriesQuery.data ?? []}
          rowKey={(r) => r.id}
          loading={categoriesQuery.isLoading}
          error={categoriesQuery.error ? getApiErrorMessage(categoriesQuery.error) : null}
          onRetry={() => categoriesQuery.refetch()}
          rowActions={(row) => (
            <>
              <Button
                size="sm"
                variant="outline"
                icon={<Edit2 className="h-3.5 w-3.5" />}
                onClick={() => {
                  setEditingCat(row);
                  setCatName(row.name);
                  setCatDesc(row.description || '');
                  setCatModalOpen(true);
                }}
              >
                Edit
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={toggleCategoryMutation.isPending}
                onClick={() => toggleCategoryMutation.mutate(row)}
              >
                {row.isActive ? 'Deactivate' : 'Activate'}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={(row.skillsCount ?? 0) > 0}
                title={
                  (row.skillsCount ?? 0) > 0
                    ? 'Cannot delete category while skills exist under it'
                    : 'Delete empty category'
                }
                icon={<Trash2 className="h-3.5 w-3.5 text-[#B91C1C]" />}
                onClick={() => setDeleteCatTarget(row)}
              >
                Delete
              </Button>
            </>
          )}
        />
      )}

      {/* Category Modal */}
      <Modal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title={editingCat ? 'Edit Skill Category' : 'Add Skill Category'}
        footer={
          <>
            <Button variant="outline" onClick={() => setCatModalOpen(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button
              onClick={() => saveCategoryMutation.mutate()}
              loading={saveCategoryMutation.isPending}
              disabled={!catName.trim()}
              className="w-full sm:w-auto"
            >
              Save Category
            </Button>
          </>
        }
      >
        <div className="space-y-4 pt-1">
          <Input
            label="Category Name"
            required
            placeholder="e.g. Cloud & DevOps"
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
          />
          <Textarea
            label="Description"
            placeholder="Short summary of skills in this category"
            value={catDesc}
            onChange={(e) => setCatDesc(e.target.value)}
          />
        </div>
      </Modal>

      {/* Skill Modal */}
      <Modal
        open={skillModalOpen}
        onClose={() => setSkillModalOpen(false)}
        title={editingSkill ? 'Edit Technology / Skill' : 'Add Technology / Skill'}
        footer={
          <>
            <Button variant="outline" onClick={() => setSkillModalOpen(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button
              onClick={() => saveSkillMutation.mutate()}
              loading={saveSkillMutation.isPending}
              disabled={!skillName.trim() || !skillCategoryId}
              className="w-full sm:w-auto"
            >
              Save Skill
            </Button>
          </>
        }
      >
        <div className="space-y-4 pt-1">
          <Select
            label="Category"
            required
            value={skillCategoryId}
            onChange={(e) => setSkillCategoryId(e.target.value)}
            options={activeCategories.map((c) => ({ label: c.name, value: c.id }))}
          />
          <Input
            label="Technology / Skill Name"
            required
            placeholder="e.g. Spring Boot"
            value={skillName}
            onChange={(e) => setSkillName(e.target.value)}
          />
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteSkillTarget)}
        onClose={() => setDeleteSkillTarget(null)}
        onConfirm={() => deleteSkillTarget && deleteSkillMutation.mutate(deleteSkillTarget.id)}
        loading={deleteSkillMutation.isPending}
        variant="danger"
        title="Remove Skill"
        message={`Remove "${deleteSkillTarget?.name}"? If trainers already use this skill, it will be deactivated instead of deleted.`}
        confirmLabel="Confirm"
      />

      <ConfirmDialog
        open={Boolean(deleteCatTarget)}
        onClose={() => setDeleteCatTarget(null)}
        onConfirm={() => deleteCatTarget && deleteCategoryMutation.mutate(deleteCatTarget.id)}
        loading={deleteCategoryMutation.isPending}
        variant="danger"
        title="Delete Empty Category"
        message={`Permanently delete category "${deleteCatTarget?.name}"?`}
        confirmLabel="Delete"
      />
    </div>
  );
};
