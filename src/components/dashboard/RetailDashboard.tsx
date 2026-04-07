import { useState, useEffect } from 'react';
import { User } from '@supabase/supabase-js';
import { useRetailProposals } from '@/hooks/useRetailProposals';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { Plus, Trash2, Receipt, Loader2, FileUp } from 'lucide-react';
import { RetailProposal } from '@/types/retail';

interface RetailDashboardProps {
  user: User;
  onOpenProposal: (proposal: RetailProposal) => void;
  onNewProposal: () => void;
  onUploadInsuranceScope?: () => void;
}

export const RetailDashboard = ({ user, onOpenProposal, onNewProposal, onUploadInsuranceScope }: RetailDashboardProps) => {
  const { proposals, isLoading, deleteProposal } = useRetailProposals(user.id);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [userCompanyId, setUserCompanyId] = useState<string | null>(null);

  useEffect(() => {
    const fetchCompany = async () => {
      const { data } = await supabase
        .from('user_companies')
        .select('company_id')
        .eq('user_id', user.id)
        .maybeSingle();
      
      if (data?.company_id) {
        setUserCompanyId(data.company_id);
      }
    };
    fetchCompany();
  }, [user.id]);

  const handleDeleteProposal = async (e: React.MouseEvent, proposalId: string) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this proposal?')) {
      setDeletingId(proposalId);
      const { error } = await deleteProposal(proposalId);
      if (!error) {
        setTimeout(() => setDeletingId(null), 500);
      } else {
        setDeletingId(null);
      }
    }
  };

  const calculateProposalTotal = (proposal: RetailProposal): number => {
    return proposal.lineItems
      .filter(item => !item.excluded)
      .reduce((sum, item) => sum + item.totalPrice, 0);
  };

  return (
    <div className="flex flex-col h-full">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-0 mb-4 sm:mb-6">
        <div>
          <h1 className="text-lg sm:text-xl md:text-2xl font-display font-bold text-foreground">Axiom Proposals</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Create custom estimates for retail/direct-to-customer work
          </p>
        </div>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          {onUploadInsuranceScope && (
            <Button
              onClick={onUploadInsuranceScope}
              variant="outline"
              className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 text-xs sm:text-sm flex-1 sm:flex-none justify-center font-semibold"
            >
              <FileUp className="w-4 h-4 sm:w-5 sm:h-5" />
              <span>Upload Insurance Scope</span>
            </Button>
          )}
          <Button
            onClick={onNewProposal}
            className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 text-xs sm:text-sm flex-1 sm:flex-none justify-center bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-md"
          >
            <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
            <span>Create New Proposal</span>
          </Button>
        </div>
      </header>

      {isLoading && (
        <div className="flex justify-center py-12">
          <LoadingSpinner size="lg" text="Loading your proposals..." />
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 overflow-y-auto">
        {proposals.length === 0 && !isLoading && (
          <div className="col-span-full text-center py-12">
            <Receipt className="w-16 h-16 mx-auto text-muted-foreground/50 mb-4" />
            <p className="text-foreground font-medium">
              No proposals found. Click 'Create New Proposal' to get started!
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              Upload an EagleView report or enter measurements manually to create a retail estimate.
            </p>
          </div>
        )}

        {proposals.map(proposal => (
          <div
            key={proposal.id}
            className="bg-card p-5 rounded-xl border border-border shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-pointer"
            onClick={() => onOpenProposal(proposal)}
          >
            <div className="flex items-start gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Receipt className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-semibold text-card-foreground truncate">
                  {proposal.title}
                </h3>
                {proposal.customerName && (
                  <p className="text-sm text-muted-foreground font-medium truncate">
                    {proposal.customerName}
                  </p>
                )}
              </div>
            </div>
            
            <p className="text-xs text-muted-foreground mb-3">
              {new Date(proposal.lastSaved).toLocaleDateString()}
            </p>
            
            {/* Quick stats */}
            <div className="flex flex-wrap gap-2 mb-3">
              {proposal.roofSquares && (
                <span className="bg-muted border border-border px-2 py-1 rounded-md text-xs text-card-foreground font-medium">
                  {proposal.roofSquares} sq
                </span>
              )}
              {proposal.predominantPitch && (
                <span className="bg-muted border border-border px-2 py-1 rounded-md text-xs text-card-foreground font-medium">
                  {proposal.predominantPitch}
                </span>
              )}
              {proposal.lineItems.length > 0 && (
                <span className="bg-muted border border-border px-2 py-1 rounded-md text-xs text-card-foreground font-medium">
                  {proposal.lineItems.length} items
                </span>
              )}
            </div>

            {/* Total */}
            <p className="text-xl font-bold text-primary">
              ${calculateProposalTotal(proposal).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>

            <div className="flex justify-between items-center pt-3 mt-3 border-t border-border">
              <Button
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenProposal(proposal);
                }}
                size="sm"
                className="text-sm font-medium rounded-full bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                View/Edit
              </Button>
              <button
                onClick={(e) => handleDeleteProposal(e, proposal.id)}
                disabled={deletingId === proposal.id}
                className="text-sm text-muted-foreground hover:text-destructive ml-2 p-2 disabled:opacity-50 transition-colors rounded-full hover:bg-destructive/10"
                title="Delete Proposal"
              >
                {deletingId === proposal.id ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};