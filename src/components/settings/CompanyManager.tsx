import { useState, useEffect, useRef } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EG_PRIMARY_PURPLE } from '@/lib/constants';
import { Building2, Plus, Pencil, Trash2, Upload, X, Users, ImageIcon, Palette } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { CompanyThemeEditor } from './CompanyThemeEditor';
import { useMasterAdmin } from '@/hooks/useMasterAdmin';
interface Company {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  logo_path: string | null;
  created_at: string;
}
interface CompanyFormData {
  name: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  phone: string;
  email: string;
  website: string;
}
interface UserWithProfile {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
}
interface CompanyManagerProps {
  user: User;
}
const initialFormData: CompanyFormData = {
  name: '',
  address: '',
  city: '',
  state: '',
  zip: '',
  phone: '',
  email: '',
  website: ''
};
export const CompanyManager = ({
  user
}: CompanyManagerProps) => {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [formData, setFormData] = useState<CompanyFormData>(initialFormData);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState<string | null>(null);
  const [pendingLogo, setPendingLogo] = useState<{
    file: File;
    preview: string;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dialogFileInputRef = useRef<HTMLInputElement>(null);

  // User assignment state
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [allUsers, setAllUsers] = useState<UserWithProfile[]>([]);
  const [companyUsers, setCompanyUsers] = useState<string[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  
  // Theme editor state
  const [themeDialogOpen, setThemeDialogOpen] = useState(false);
  const [themeCompany, setThemeCompany] = useState<Company | null>(null);
  const [deletingCompany, setDeletingCompany] = useState<string | null>(null);

  const { isMasterAdmin } = useMasterAdmin(user.id);

  const handleOpenThemeDialog = (company: Company) => {
    setThemeCompany(company);
    setThemeDialogOpen(true);
  };
  useEffect(() => {
    fetchCompanies();
  }, []);
  const fetchCompanies = async () => {
    try {
      const {
        data,
        error
      } = await supabase.from('companies').select('*').order('name');
      if (error) throw error;
      setCompanies(data || []);
    } catch (error) {
      console.error('Error fetching companies:', error);
    }
  };
  const fetchUsersForCompany = async (companyId: string) => {
    setLoadingUsers(true);
    try {
      // Fetch all profiles
      const {
        data: profiles,
        error: profilesError
      } = await supabase.from('profiles').select('id, email, first_name, last_name');
      if (profilesError) throw profilesError;

      // Fetch users assigned to this company
      const {
        data: assignments,
        error: assignmentsError
      } = await supabase.from('user_companies').select('user_id').eq('company_id', companyId);
      if (assignmentsError) throw assignmentsError;
      setAllUsers(profiles || []);
      setCompanyUsers(assignments?.map(a => a.user_id) || []);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast.error('Failed to load users');
    } finally {
      setLoadingUsers(false);
    }
  };
  const handleOpenAssignDialog = (company: Company) => {
    setSelectedCompany(company);
    setAssignDialogOpen(true);
    fetchUsersForCompany(company.id);
  };
  const handleToggleUserAssignment = async (userId: string) => {
    if (!selectedCompany) return;
    const isAssigned = companyUsers.includes(userId);
    try {
      if (isAssigned) {
        // Remove assignment
        const {
          error
        } = await supabase.from('user_companies').delete().eq('user_id', userId).eq('company_id', selectedCompany.id);
        if (error) throw error;
        setCompanyUsers(prev => prev.filter(id => id !== userId));
        toast.success('User removed from company');
      } else {
        // Add assignment
        const {
          error
        } = await supabase.from('user_companies').insert({
          user_id: userId,
          company_id: selectedCompany.id
        });
        if (error) throw error;
        setCompanyUsers(prev => [...prev, userId]);
        toast.success('User assigned to company');
      }
    } catch (error: any) {
      console.error('Error toggling assignment:', error);
      toast.error(`Failed to update assignment: ${error.message}`);
    }
  };
  const handleCreateOrUpdate = async () => {
    if (!formData.name.trim()) {
      toast.error('Company name is required');
      return;
    }
    setIsLoading(true);
    try {
      if (editingCompany) {
        const {
          error
        } = await supabase.from('companies').update({
          name: formData.name.trim(),
          address: formData.address.trim() || null,
          city: formData.city.trim() || null,
          state: formData.state.trim() || null,
          zip: formData.zip.trim() || null,
          phone: formData.phone.trim() || null,
          email: formData.email.trim() || null,
          website: formData.website.trim() || null
        }).eq('id', editingCompany.id);
        if (error) throw error;
        toast.success('Company updated');
      } else {
        const {
          error
        } = await supabase.from('companies').insert({
          name: formData.name.trim(),
          address: formData.address.trim() || null,
          city: formData.city.trim() || null,
          state: formData.state.trim() || null,
          zip: formData.zip.trim() || null,
          phone: formData.phone.trim() || null,
          email: formData.email.trim() || null,
          website: formData.website.trim() || null
        });
        if (error) throw error;
        toast.success('Company created');
      }
      setIsDialogOpen(false);
      setFormData(initialFormData);
      setEditingCompany(null);
      fetchCompanies();
    } catch (error: any) {
      console.error('Error saving company:', error);
      toast.error(`Failed to save company: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };
  const handleEdit = (company: Company) => {
    setEditingCompany(company);
    setFormData({
      name: company.name,
      address: company.address || '',
      city: company.city || '',
      state: company.state || '',
      zip: company.zip || '',
      phone: company.phone || '',
      email: company.email || '',
      website: company.website || ''
    });
    setPendingLogo(null);
    setIsDialogOpen(true);
  };
  const handleRemoveLogo = async (company: Company) => {
    if (!company.logo_path) return;
    try {
      await supabase.storage.from('company-logos').remove([company.logo_path]);
      const {
        error
      } = await supabase.from('companies').update({
        logo_path: null
      }).eq('id', company.id);
      if (error) throw error;
      toast.success('Logo removed');
      fetchCompanies();
    } catch (error: any) {
      console.error('Error removing logo:', error);
      toast.error(`Failed to remove logo: ${error.message}`);
    }
  };
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };
  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };
  const handleDropInDialog = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await handleDialogLogoSelect(file);
    }
  };
  const handleDialogLogoSelect = async (file: File) => {
    const isImage = file.type.startsWith('image/');
    const isPdf = file.type === 'application/pdf';
    if (!isImage && !isPdf) {
      toast.error('Please upload a PNG, JPG, or PDF file');
      return;
    }
    try {
      let previewBlob: Blob = file;
      if (isPdf) {
        toast.info('Converting PDF to image...');
        previewBlob = await convertPdfToImage(file);
      }
      const previewUrl = URL.createObjectURL(previewBlob);
      setPendingLogo({
        file,
        preview: previewUrl
      });
    } catch (error: any) {
      console.error('Error preparing logo preview:', error);
      toast.error(`Failed to prepare logo: ${error.message}`);
    }
  };
  const handleSaveWithLogo = async () => {
    if (!formData.name.trim()) {
      toast.error('Company name is required');
      return;
    }
    setIsLoading(true);
    try {
      let companyId = editingCompany?.id;
      if (editingCompany) {
        const {
          error
        } = await supabase.from('companies').update({
          name: formData.name.trim(),
          address: formData.address.trim() || null,
          city: formData.city.trim() || null,
          state: formData.state.trim() || null,
          zip: formData.zip.trim() || null,
          phone: formData.phone.trim() || null,
          email: formData.email.trim() || null,
          website: formData.website.trim() || null
        }).eq('id', editingCompany.id);
        if (error) throw error;
      } else {
        const {
          data,
          error
        } = await supabase.from('companies').insert({
          name: formData.name.trim(),
          address: formData.address.trim() || null,
          city: formData.city.trim() || null,
          state: formData.state.trim() || null,
          zip: formData.zip.trim() || null,
          phone: formData.phone.trim() || null,
          email: formData.email.trim() || null,
          website: formData.website.trim() || null
        }).select('id').single();
        if (error) throw error;
        companyId = data.id;
      }

      // Upload pending logo if exists
      if (pendingLogo && companyId) {
        const isPdf = pendingLogo.file.type === 'application/pdf';
        let uploadBlob: Blob = pendingLogo.file;
        if (isPdf) {
          uploadBlob = await convertPdfToImage(pendingLogo.file);
        }
        const fileExt = isPdf ? 'png' : pendingLogo.file.name.split('.').pop() || 'png';
        const filePath = `${companyId}/logo.${fileExt}`;

        // Delete old logo if exists
        if (editingCompany?.logo_path) {
          await supabase.storage.from('company-logos').remove([editingCompany.logo_path]);
        }
        const {
          error: uploadError
        } = await supabase.storage.from('company-logos').upload(filePath, uploadBlob, {
          upsert: true,
          contentType: isPdf ? 'image/png' : pendingLogo.file.type
        });
        if (uploadError) throw uploadError;
        await supabase.from('companies').update({
          logo_path: filePath
        }).eq('id', companyId);
      }
      toast.success(editingCompany ? 'Company updated' : 'Company created');
      setIsDialogOpen(false);
      setFormData(initialFormData);
      setEditingCompany(null);
      setPendingLogo(null);
      fetchCompanies();
    } catch (error: any) {
      console.error('Error saving company:', error);
      toast.error(`Failed to save company: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };
  const handleDelete = async (company: Company) => {
    if (!isMasterAdmin) {
      toast.error('Only the Master Admin can delete companies');
      return;
    }
    if (!confirm(`PERMANENTLY DELETE "${company.name}"? This will remove ALL related data (price lists, catalog items, labor adjustments, custom trades, user assignments, etc.). This cannot be undone.`)) return;
    
    setDeletingCompany(company.id);
    try {
      const { data, error } = await supabase.functions.invoke('master-admin-delete', {
        body: { action: 'delete_company', target_id: company.id },
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Delete failed');
      toast.success(`Company "${company.name}" permanently deleted`);
      fetchCompanies();
    } catch (error: any) {
      console.error('Error deleting company:', error);
      toast.error(`Failed to delete company: ${error.message}`);
    } finally {
      setDeletingCompany(null);
    }
  };
  const convertPdfToImage = async (file: File): Promise<Blob> => {
    const pdfjsLib = await import('pdfjs-dist');
    pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({
      data: arrayBuffer
    }).promise;
    const page = await pdf.getPage(1);
    const scale = 2; // Higher scale for better quality
    const viewport = page.getViewport({
      scale
    });
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d')!;
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({
      canvasContext: context,
      viewport
    }).promise;
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => {
        if (blob) resolve(blob);else reject(new Error('Failed to convert PDF to image'));
      }, 'image/png', 1.0);
    });
  };
  const handleLogoUpload = async (company: Company, file: File) => {
    const isImage = file.type.startsWith('image/');
    const isPdf = file.type === 'application/pdf';
    if (!isImage && !isPdf) {
      toast.error('Please upload a PNG, JPG, or PDF file');
      return;
    }
    setUploadingLogo(company.id);
    try {
      let uploadBlob: Blob = file;
      let fileExt = 'png';
      if (isPdf) {
        toast.info('Converting PDF to image...');
        uploadBlob = await convertPdfToImage(file);
      } else {
        fileExt = file.name.split('.').pop() || 'png';
        uploadBlob = file;
      }
      const filePath = `${company.id}/logo.${fileExt}`;

      // Delete old logo if exists
      if (company.logo_path) {
        await supabase.storage.from('company-logos').remove([company.logo_path]);
      }

      // Upload new logo
      const {
        error: uploadError
      } = await supabase.storage.from('company-logos').upload(filePath, uploadBlob, {
        upsert: true,
        contentType: isPdf ? 'image/png' : file.type
      });
      if (uploadError) throw uploadError;

      // Update company with logo path
      const {
        error: updateError
      } = await supabase.from('companies').update({
        logo_path: filePath
      }).eq('id', company.id);
      if (updateError) throw updateError;
      toast.success('Logo uploaded');
      fetchCompanies();
    } catch (error: any) {
      console.error('Error uploading logo:', error);
      toast.error(`Failed to upload logo: ${error.message}`);
    } finally {
      setUploadingLogo(null);
    }
  };
  const getLogoUrl = (logoPath: string | null) => {
    if (!logoPath) return null;
    const {
      data
    } = supabase.storage.from('company-logos').getPublicUrl(logoPath);
    return data.publicUrl;
  };
  const handleNewCompany = () => {
    setEditingCompany(null);
    setFormData(initialFormData);
    setIsDialogOpen(true);
  };
  const getUserDisplayName = (user: UserWithProfile) => {
    if (user.first_name || user.last_name) {
      return [user.first_name, user.last_name].filter(Boolean).join(' ');
    }
    return user.email;
  };
  return <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Building2 className="w-6 h-6 text-primary" />
          <h2 className="text-xl font-semibold text-foreground">Companies / Organizations</h2>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleNewCompany} className="font-sans bg-primary">
              <Plus className="w-4 h-4 mr-2" />
              Add Company
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingCompany ? 'Edit Company' : 'Add New Company'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <Input placeholder="Company Name *" value={formData.name} onChange={e => setFormData(prev => ({
              ...prev,
              name: e.target.value
            }))} />
              
              {/* Company Logo Section */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-primary" />
                  Company Logo
                </label>
                <div className={`border-2 border-dashed rounded-lg p-4 transition-colors ${isDragging ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}`} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDropInDialog}>
                  {pendingLogo ? <div className="flex items-center gap-4">
                      <img src={pendingLogo.preview} alt="Logo preview" className="w-20 h-20 object-contain rounded border border-border" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-foreground truncate">
                          {pendingLogo.file.name}
                        </p>
                        <p className="text-xs text-muted-foreground">New logo (pending save)</p>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => {
                    URL.revokeObjectURL(pendingLogo.preview);
                    setPendingLogo(null);
                  }} className="text-destructive hover:bg-destructive/10">
                        <X className="w-4 h-4" />
                      </Button>
                    </div> : editingCompany?.logo_path ? <div className="flex items-center gap-4">
                      <img src={getLogoUrl(editingCompany.logo_path) || ''} alt="Current logo" className="w-20 h-20 object-contain rounded border border-border" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-foreground">Current Logo</p>
                        <p className="text-xs text-muted-foreground">Drag & drop or click to replace</p>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => handleRemoveLogo(editingCompany)} className="text-destructive hover:bg-destructive/10" title="Remove logo">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div> : <div className="text-center py-4">
                      <Upload className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                      <p className="text-sm text-muted-foreground">
                        Drag & drop your logo here, or click to browse
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Supports PNG, JPG, or PDF
                      </p>
                    </div>}
                  <input type="file" ref={dialogFileInputRef} className="hidden" accept="image/*,.pdf,application/pdf" onChange={e => {
                  const file = e.target.files?.[0];
                  if (file) handleDialogLogoSelect(file);
                  e.target.value = '';
                }} />
                </div>
                {!pendingLogo && !editingCompany?.logo_path && <Button type="button" variant="outline" size="sm" onClick={() => dialogFileInputRef.current?.click()} className="w-full">
                    <Upload className="w-4 h-4 mr-2" />
                    Choose File
                  </Button>}
                {(pendingLogo || editingCompany?.logo_path) && !pendingLogo && <Button type="button" variant="outline" size="sm" onClick={() => dialogFileInputRef.current?.click()} className="w-full">
                    <Upload className="w-4 h-4 mr-2" />
                    Replace Logo
                  </Button>}
              </div>

              <Input placeholder="Address" value={formData.address} onChange={e => setFormData(prev => ({
              ...prev,
              address: e.target.value
            }))} />
              <div className="grid grid-cols-3 gap-2">
                <Input placeholder="City" value={formData.city} onChange={e => setFormData(prev => ({
                ...prev,
                city: e.target.value
              }))} />
                <Input placeholder="State" value={formData.state} onChange={e => setFormData(prev => ({
                ...prev,
                state: e.target.value
              }))} />
                <Input placeholder="ZIP" value={formData.zip} onChange={e => setFormData(prev => ({
                ...prev,
                zip: e.target.value
              }))} />
              </div>
              <Input placeholder="Phone" value={formData.phone} onChange={e => setFormData(prev => ({
              ...prev,
              phone: e.target.value
            }))} />
              <Input placeholder="Email" type="email" value={formData.email} onChange={e => setFormData(prev => ({
              ...prev,
              email: e.target.value
            }))} />
              <Input placeholder="Website" value={formData.website} onChange={e => setFormData(prev => ({
              ...prev,
              website: e.target.value
            }))} />
              <Button onClick={handleSaveWithLogo} disabled={isLoading} className="w-full bg-primary">
                {isLoading ? 'Saving...' : editingCompany ? 'Update Company' : 'Create Company'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <p className="text-sm text-muted-foreground">
        Manage companies and their branding. Company info will auto-populate on PDF exports for assigned users.
      </p>

      {companies.length === 0 ? <p className="text-muted-foreground text-sm">No companies added yet.</p> : <div className="grid gap-4">
          {companies.map(company => <div key={company.id} className="bg-card border border-border rounded-lg p-4 flex flex-col sm:flex-row items-start gap-4">
              <div className="flex-shrink-0">
                {company.logo_path ? <img src={getLogoUrl(company.logo_path) || ''} alt={`${company.name} logo`} className="w-16 h-16 object-contain rounded" /> : <div className="w-16 h-16 bg-muted rounded flex items-center justify-center">
                    <Building2 className="w-8 h-8 text-muted-foreground" />
                  </div>}
              </div>
              <div className="flex-grow min-w-0">
                <h3 className="font-semibold text-foreground truncate">{company.name}</h3>
                {(company.address || company.city || company.state) && <p className="text-sm text-muted-foreground">
                    {[company.address, company.city, company.state, company.zip].filter(Boolean).join(', ')}
                  </p>}
                {company.phone && <p className="text-sm text-muted-foreground">{company.phone}</p>}
                {company.email && <p className="text-sm text-muted-foreground">{company.email}</p>}
              </div>
              <div className="flex-shrink-0 flex flex-wrap items-center gap-2">
                <input type="file" accept="image/*,.pdf,application/pdf" className="hidden" ref={fileInputRef} onChange={e => {
            const file = e.target.files?.[0];
            if (file) handleLogoUpload(company, file);
            e.target.value = '';
          }} />
                <Button variant="outline" size="sm" onClick={() => handleOpenAssignDialog(company)} title="Manage users">
                  <Users className="w-4 h-4" />
                </Button>
                <Button variant="outline" size="sm" onClick={() => handleOpenThemeDialog(company)} title="Edit PDF theme colors">
                  <Palette className="w-4 h-4" />
                </Button>
                <Button variant="outline" size="sm" onClick={() => {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = 'image/*,.pdf,application/pdf';
            input.onchange = e => {
              const file = (e.target as HTMLInputElement).files?.[0];
              if (file) handleLogoUpload(company, file);
            };
            input.click();
          }} disabled={uploadingLogo === company.id} title="Upload logo (PNG, JPG, or PDF)">
                  <Upload className={`w-4 h-4 ${uploadingLogo === company.id ? 'animate-pulse' : ''}`} />
                </Button>
                <Button variant="outline" size="sm" onClick={() => handleEdit(company)} title="Edit company">
                  <Pencil className="w-4 h-4" />
                </Button>
                {isMasterAdmin && (
                <Button variant="outline" size="sm" onClick={() => handleDelete(company)} disabled={deletingCompany === company.id} className="text-destructive hover:bg-destructive/10" title="Delete company (Master Admin only)">
                  <Trash2 className={`w-4 h-4 ${deletingCompany === company.id ? 'animate-spin' : ''}`} />
                </Button>
                )}
              </div>
            </div>)}
        </div>}

      {/* User Assignment Dialog */}
      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              Assign Users to {selectedCompany?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="mt-4">
            {loadingUsers ? <p className="text-muted-foreground text-sm">Loading users...</p> : allUsers.length === 0 ? <p className="text-muted-foreground text-sm">No users found.</p> : <div className="space-y-2 max-h-64 overflow-y-auto">
                {allUsers.map(u => <div key={u.id} className="flex items-center justify-between p-2 rounded hover:bg-muted/50 cursor-pointer" onClick={() => handleToggleUserAssignment(u.id)}>
                    <div>
                      <p className="font-medium text-sm text-foreground">{getUserDisplayName(u)}</p>
                      <p className="text-xs text-muted-foreground">{u.email}</p>
                    </div>
                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${companyUsers.includes(u.id) ? 'bg-primary border-primary' : 'border-muted-foreground'}`}>
                      {companyUsers.includes(u.id) && <span className="text-primary-foreground text-xs">✓</span>}
                    </div>
                  </div>)}
              </div>}
          </div>
        </DialogContent>
      </Dialog>

      {/* Theme Editor Dialog */}
      <Dialog open={themeDialogOpen} onOpenChange={setThemeDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Palette className="w-5 h-5 text-primary" />
              PDF Theme for {themeCompany?.name}
            </DialogTitle>
          </DialogHeader>
          {themeCompany && (
            <CompanyThemeEditor 
              companyId={themeCompany.id} 
              companyName={themeCompany.name}
              logoUrl={getLogoUrl(themeCompany.logo_path)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>;
};