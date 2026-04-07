import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Download, BookOpen, Shield, ChevronDown, ChevronRight, FileText, Receipt, Brain, AlertTriangle, RotateCcw, Waves, FolderDown, DollarSign } from 'lucide-react';
import { KronosIcon } from '@/components/kronos/KronosIcon';
import { generateArcanePdf } from './truScopePdfContent';
import { DataPurgeManager } from '@/components/settings/DataPurgeManager';
import { useMasterAdmin } from '@/hooks/useMasterAdmin';

const STORAGE_BASE = 'https://kwljhgjqggvnltabjaaq.supabase.co/storage/v1/object/public/platform-documents';

const PLATFORM_DOCUMENTS = [
  {
    name: 'Prism Intelligence Platform Guide',
    description: 'Complete overview of all modules, features, and compliance information',
    url: `${STORAGE_BASE}/Prism_Intelligence_Platform_Guide.pdf`,
    icon: BookOpen,
    color: 'text-primary',
  },
  {
    name: 'Extracta — Module Guide',
    description: 'Insurance estimate parser & trade categorizer instructions',
    url: `${STORAGE_BASE}/Prism_Module_01_Extracta.pdf`,
    icon: FileText,
    color: 'text-blue-400',
  },
  {
    name: 'Axiom — Module Guide',
    description: 'Retail & supplement proposal builder instructions',
    url: `${STORAGE_BASE}/Prism_Module_02_Axiom.pdf`,
    icon: Receipt,
    color: 'text-orange-400',
  },
  {
    name: 'Kratos GPT — Module Guide',
    description: 'AI-powered claims consulting assistant instructions',
    url: `${STORAGE_BASE}/Prism_Module_03_Kratos_GPT.pdf`,
    icon: Brain,
    color: 'text-emerald-400',
  },
  {
    name: 'Prometheus — Module Guide',
    description: 'Autonomous AI supplement generator instructions',
    url: `${STORAGE_BASE}/Prism_Module_04_Prometheus.pdf`,
    icon: Waves,
    color: 'text-violet-400',
  },
  {
    name: 'Arcane University — Module Guide',
    description: 'Learning center & compliance hub instructions',
    url: `${STORAGE_BASE}/Prism_Module_05_Arcane_University.pdf`,
    icon: Shield,
    color: 'text-red-400',
  },
  {
    name: 'Prism Pro — Pricing Plan',
    description: 'Core estimating & proposal suite — $69/mo',
    url: `${STORAGE_BASE}/Prism_Pricing_Plan_01_Pro.pdf`,
    icon: DollarSign,
    color: 'text-blue-400',
  },
  {
    name: 'Prism Pro + — Pricing Plan',
    description: 'Full AI intelligence suite — $119/mo',
    url: `${STORAGE_BASE}/Prism_Pricing_Plan_02_Pro_Plus.pdf`,
    icon: DollarSign,
    color: 'text-violet-400',
  },
];

interface LearningCenterProps {
  userId?: string;
  onReplayOnboarding?: () => void;
}

export const LearningCenter = ({ userId, onReplayOnboarding }: LearningCenterProps) => {
  const { isMasterAdmin } = useMasterAdmin(userId || '');
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    overview: true,
  });

  const toggleSection = (key: string) => {
    setOpenSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleDownloadPdf = () => {
    generateArcanePdf();
  };

  return (
    <div className="p-3 sm:p-4 md:p-8 w-full h-full flex flex-col bg-secondary overflow-y-auto">
      <div className="max-w-4xl mx-auto w-full space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-primary tracking-wider uppercase">
              Arcane University
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">
              Everything you need to get the most out of Prism
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            {onReplayOnboarding && (
              <Button variant="outline" onClick={onReplayOnboarding} className="flex items-center gap-2">
                <RotateCcw className="w-4 h-4" />
                <span>Replay Onboarding</span>
              </Button>
            )}
            <Button onClick={handleDownloadPdf} className="flex items-center gap-2">
              <Download className="w-4 h-4" />
              <span>Download "What is Prism?" PDF</span>
            </Button>
          </div>
        </div>

        {/* What is Arcane Overview */}
        <Card>
          <Collapsible open={openSections.overview} onOpenChange={() => toggleSection('overview')}>
            <CollapsibleTrigger className="w-full">
              <CardHeader className="flex flex-row items-center gap-3 cursor-pointer hover:bg-secondary/50 transition-colors rounded-t-lg">
                <BookOpen className="w-5 h-5 text-primary flex-shrink-0" />
                <div className="text-left flex-1">
                   <CardTitle className="text-lg">What is Prism?</CardTitle>
                   <CardDescription>Platform overview and why it matters</CardDescription>
                </div>
                {openSections.overview ? <ChevronDown className="w-5 h-5 text-muted-foreground" /> : <ChevronRight className="w-5 h-5 text-muted-foreground" />}
              </CardHeader>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <CardContent className="space-y-4 text-sm text-foreground leading-relaxed">
                <p>
                  <strong>Prism</strong> is an independent contractor tool designed to help roofing and restoration professionals 
                  parse, analyze, and manage insurance estimates and retail proposals with speed and accuracy. It is <em>not</em> affiliated 
                  with any insurance carrier, adjuster network, or legal service.
                </p>
                <p>
                  The platform breaks down complex Xactimate-style estimates into organized, trade-by-trade summaries—giving contractors 
                  a clear view of what's included, what's excluded, and where the numbers stand. This transparency empowers better 
                  conversations with homeowners and adjusters alike.
                </p>
                <h4 className="font-bold text-primary uppercase tracking-wider text-xs mt-4">Why It Matters</h4>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Reduces hours of manual estimate review to minutes</li>
                  <li>Provides structured, professional-grade PDF reports</li>
                  <li>Helps identify missing line items and potential supplement opportunities</li>
                  <li>Keeps your data organized and accessible per-company</li>
                </ul>
              </CardContent>
            </CollapsibleContent>
          </Collapsible>
        </Card>

        {/* Extracta Module */}
        <Card>
          <Collapsible open={openSections.cipher} onOpenChange={() => toggleSection('cipher')}>
            <CollapsibleTrigger className="w-full">
              <CardHeader className="flex flex-row items-center gap-3 cursor-pointer hover:bg-secondary/50 transition-colors rounded-t-lg">
                <FileText className="w-5 h-5 text-primary flex-shrink-0" />
                <div className="text-left flex-1">
                   <CardTitle className="text-lg">Extracta — Insurance Estimate Parser</CardTitle>
                   <CardDescription>How to parse and analyze insurance estimates</CardDescription>
                </div>
                {openSections.cipher ? <ChevronDown className="w-5 h-5 text-muted-foreground" /> : <ChevronRight className="w-5 h-5 text-muted-foreground" />}
              </CardHeader>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <CardContent className="space-y-4 text-sm text-foreground leading-relaxed">
                 <h4 className="font-bold text-primary uppercase tracking-wider text-xs">How to Use Extracta</h4>
                 <ol className="list-decimal pl-5 space-y-2">
                   <li><strong>Create a New Estimate:</strong> Click "New Estimate" from the Extracta tab on your dashboard.</li>
                  <li><strong>Upload or Paste:</strong> Upload an insurance estimate PDF or paste the raw text directly into the input area.</li>
                  <li><strong>Parse:</strong> Click "Parse" to let the system extract line items, totals, and trade categories automatically.</li>
                  <li><strong>Review & Adjust:</strong> Review the structured breakdown. Toggle trades on/off to see how inclusions affect totals. Edit line items if needed.</li>
                  <li><strong>Edit Scope Summary:</strong> Customize the scope statement that will appear at the top of your PDF export.</li>
                  <li><strong>Export PDF:</strong> Click "Preview PDF" to generate a branded report you can share with homeowners or adjusters.</li>
                </ol>

                <h4 className="font-bold text-primary uppercase tracking-wider text-xs mt-4">Key Features</h4>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Automatic trade categorization (Roof, Gutters, Siding, etc.)</li>
                  <li>Multi-structure detection for complex estimates</li>
                  <li>RCV, ACV, depreciation, O&P, and tax breakdowns</li>
                  <li>Drag-and-drop line item reordering</li>
                  <li>Company-branded PDF exports</li>
                </ul>
              </CardContent>
            </CollapsibleContent>
          </Collapsible>
        </Card>

        {/* Axiom Module */}
        <Card>
          <Collapsible open={openSections.axiom} onOpenChange={() => toggleSection('axiom')}>
            <CollapsibleTrigger className="w-full">
              <CardHeader className="flex flex-row items-center gap-3 cursor-pointer hover:bg-secondary/50 transition-colors rounded-t-lg">
                <Receipt className="w-5 h-5 text-primary flex-shrink-0" />
                <div className="text-left flex-1">
                  <CardTitle className="text-lg">Axiom — Retail and Supplement Proposal Builder</CardTitle>
                  <CardDescription>How to create retail proposals and manage price lists</CardDescription>
                </div>
                {openSections.axiom ? <ChevronDown className="w-5 h-5 text-muted-foreground" /> : <ChevronRight className="w-5 h-5 text-muted-foreground" />}
              </CardHeader>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <CardContent className="space-y-4 text-sm text-foreground leading-relaxed">
                <h4 className="font-bold text-primary uppercase tracking-wider text-xs">How to Use Axiom</h4>
                <ol className="list-decimal pl-5 space-y-2">
                  <li><strong>Create a New Proposal:</strong> Click "New Proposal" from the Axiom tab.</li>
                  <li><strong>Enter Customer Info:</strong> Fill in the homeowner's name, address, phone, and email.</li>
                  <li><strong>Add Measurements:</strong> Upload an EagleView report or enter roof measurements manually (squares, pitch, ridges, etc.).</li>
                  <li><strong>Select a Price List:</strong> Choose from your company's configured price lists to auto-populate line items.</li>
                  <li><strong>Customize Line Items:</strong> Add, remove, or adjust quantities and pricing for each item.</li>
                  <li><strong>Upload Insurance Scope:</strong> Optionally upload an insurance estimate to create a supplement comparison.</li>
                  <li><strong>Export PDF:</strong> Generate a professional retail proposal PDF with your company branding.</li>
                </ol>

                <h4 className="font-bold text-primary uppercase tracking-wider text-xs mt-4">Key Features</h4>
                <ul className="list-disc pl-5 space-y-1">
                  <li>EagleView report parsing for automatic measurements</li>
                  <li>Company-managed price lists with material and labor items</li>
                  <li>Waste factor calculations</li>
                  <li>Change order disclaimers included in exports</li>
                  <li>Insurance scope upload for supplement workflow</li>
                </ul>
              </CardContent>
            </CollapsibleContent>
          </Collapsible>
        </Card>

        {/* Kratos GPT Module */}
        <Card>
          <Collapsible open={openSections.prism} onOpenChange={() => toggleSection('prism')}>
            <CollapsibleTrigger className="w-full">
              <CardHeader className="flex flex-row items-center gap-3 cursor-pointer hover:bg-secondary/50 transition-colors rounded-t-lg">
                <Brain className="w-5 h-5 text-primary flex-shrink-0" />
                <div className="text-left flex-1">
                   <CardTitle className="text-lg">Kratos GPT — AI Assistant</CardTitle>
                   <CardDescription>How to use the AI-powered consulting modes</CardDescription>
                </div>
                {openSections.prism ? <ChevronDown className="w-5 h-5 text-muted-foreground" /> : <ChevronRight className="w-5 h-5 text-muted-foreground" />}
              </CardHeader>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <CardContent className="space-y-4 text-sm text-foreground leading-relaxed">
                <h4 className="font-bold text-primary uppercase tracking-wider text-xs">How to Use Kratos GPT</h4>
                <ol className="list-decimal pl-5 space-y-2">
                  <li><strong>Select a Carrier:</strong> Choose the insurance carrier relevant to your claim from the dropdown.</li>
                  <li><strong>Choose a Mode:</strong> Select from Adjuster, Contractor Consultant, or Coverage Analysis mode depending on your goal.</li>
                  <li><strong>Ask Your Question:</strong> Type your question about the claim, coverage, or scope of work.</li>
                  <li><strong>Review AI Response:</strong> The AI will provide guidance based on the selected carrier's typical practices and industry standards.</li>
                  <li><strong>Iterate:</strong> Continue the conversation to refine your understanding or explore different angles.</li>
                </ol>

                <h4 className="font-bold text-primary uppercase tracking-wider text-xs mt-4">Available Modes</h4>
                <ul className="list-disc pl-5 space-y-2">
                  <li><strong>Adjuster Mode:</strong> Simulates adjuster perspectives to help you anticipate objections and prepare responses.</li>
                  <li><strong>Contractor Consultant:</strong> Provides contractor-focused advice on scope, pricing, and negotiation strategies.</li>
                  <li><strong>Coverage Analysis:</strong> Analyzes policy language and coverage questions to help you understand what may be covered.</li>
                </ul>

                <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-4 mt-4">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-destructive mt-0.5 flex-shrink-0" />
                    <p className="text-xs text-destructive">
                      <strong>Important:</strong> Kratos GPT provides general guidance only. It does not constitute legal, coverage, or claims advice. 
                      Always verify information against actual policy documents and carrier guidelines.
                    </p>
                  </div>
                </div>
              </CardContent>
            </CollapsibleContent>
          </Collapsible>
        </Card>

        {/* Downloadable Documents & Brochures */}
        <Card className="border-primary/30">
          <Collapsible open={openSections.documents} onOpenChange={() => toggleSection('documents')}>
            <CollapsibleTrigger className="w-full">
              <CardHeader className="flex flex-row items-center gap-3 cursor-pointer hover:bg-secondary/50 transition-colors rounded-t-lg">
                <FolderDown className="w-5 h-5 text-primary flex-shrink-0" />
                <div className="text-left flex-1">
                  <CardTitle className="text-lg">Documents & Brochures</CardTitle>
                  <CardDescription>Download module guides, pricing plans, and platform documentation</CardDescription>
                </div>
                {openSections.documents ? <ChevronDown className="w-5 h-5 text-muted-foreground" /> : <ChevronRight className="w-5 h-5 text-muted-foreground" />}
              </CardHeader>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {PLATFORM_DOCUMENTS.map((doc) => {
                    const Icon = doc.icon;
                    return (
                      <a
                        key={doc.name}
                        href={doc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-start gap-3 p-3 rounded-lg border border-border hover:border-primary/50 hover:bg-secondary/80 transition-all group"
                      >
                        <Icon className={`w-5 h-5 ${doc.color} flex-shrink-0 mt-0.5`} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors truncate">
                            {doc.name}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">{doc.description}</p>
                        </div>
                        <Download className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors flex-shrink-0 mt-0.5" />
                      </a>
                    );
                  })}
                </div>
              </CardContent>
            </CollapsibleContent>
          </Collapsible>
        </Card>

        {/* Prometheus Module */}
        <Card>
          <Collapsible open={openSections.atlantis} onOpenChange={() => toggleSection('atlantis')}>
            <CollapsibleTrigger className="w-full">
              <CardHeader className="flex flex-row items-center gap-3 cursor-pointer hover:bg-secondary/50 transition-colors rounded-t-lg">
                <Waves className="w-5 h-5 text-primary flex-shrink-0" />
                <div className="text-left flex-1">
                   <CardTitle className="text-lg">Prometheus — AI Supplement Generator</CardTitle>
                   <CardDescription>How to generate, revise, and export AI-powered supplement packages</CardDescription>
                </div>
                {openSections.atlantis ? <ChevronDown className="w-5 h-5 text-muted-foreground" /> : <ChevronRight className="w-5 h-5 text-muted-foreground" />}
              </CardHeader>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <CardContent className="space-y-4 text-sm text-foreground leading-relaxed">
                 <h4 className="font-bold text-primary uppercase tracking-wider text-xs">How to Use Prometheus</h4>
                 <ol className="list-decimal pl-5 space-y-2">
                   <li><strong>Select an Extracta Job:</strong> Choose a previously parsed insurance estimate from the dropdown.</li>
                   <li><strong>Choose a Carrier:</strong> Select the insurance carrier so Prometheus can apply carrier-specific supplement strategies.</li>
                   <li><strong>Upload EagleView (Optional):</strong> Drag & drop an EagleView PDF to verify roof measurements. Quantities will only be adjusted <em>upward</em> — never reduced.</li>
                   <li><strong>Generate:</strong> Click "Generate Supplement" and Prometheus will analyze gaps, build line items, and write justification language.</li>
                  <li><strong>Review Results:</strong> View original estimate items alongside new supplement items with trade badges and totals.</li>
                  <li><strong>Revise via Chat:</strong> Use the Revision Chat to request changes, add items, or upload contractor bids. Each revision maintains the RCV failsafe.</li>
                  <li><strong>Export PDF:</strong> Generate a branded combined PDF with original + supplement items, justifications, and financial summaries.</li>
                </ol>

                <h4 className="font-bold text-primary uppercase tracking-wider text-xs mt-4">Key Features</h4>
                <ul className="list-disc pl-5 space-y-1">
                  <li><strong>RCV Failsafe:</strong> The estimate total can only go up, never down. Any AI suggestion that would lower the RCV is automatically rejected.</li>
                  <li><strong>EagleView Verification:</strong> Upload measurement reports to cross-check quantities — corrections are applied only when they increase the total.</li>
                  <li><strong>Revision Chat:</strong> Iteratively refine the supplement with natural language feedback while maintaining the failsafe.</li>
                   <li><strong>Contractor Bid Upload:</strong> Upload a contractor bid PDF and Prometheus will replace the relevant trade items with the bid, adding justification.</li>
                   <li><strong>History Tab:</strong> Revisit, re-export, or load any saved supplement into Kratos GPT as context for carrier conversations.</li>
                   <li><strong>Training Data (Admin):</strong> Admins can upload "before and after" estimate pairs to improve Prometheus's supplement strategies over time.</li>
                </ul>

                <h4 className="font-bold text-primary uppercase tracking-wider text-xs mt-4">UPPA Risk Monitoring</h4>
                 <p>
                   Prometheus automatically flags potential Unfair Property Practices Act (UPPA) concerns in the supplement output. 
                   These flags help you identify and document carrier behaviors that may warrant further review.
                </p>

                <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-4 mt-4">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-destructive mt-0.5 flex-shrink-0" />
                    <p className="text-xs text-destructive">
                       <strong>Important:</strong> Prometheus generates supplement recommendations based on AI analysis. All outputs should be reviewed 
                       by a qualified professional before submission to carriers. Prometheus does not guarantee supplement approval.
                    </p>
                  </div>
                </div>
              </CardContent>
            </CollapsibleContent>
          </Collapsible>
        </Card>

        <Card className="border-primary/30">
          <Collapsible open={openSections.privacy} onOpenChange={() => toggleSection('privacy')}>
            <CollapsibleTrigger className="w-full">
              <CardHeader className="flex flex-row items-center gap-3 cursor-pointer hover:bg-secondary/50 transition-colors rounded-t-lg">
                <Shield className="w-5 h-5 text-primary flex-shrink-0" />
                <div className="text-left flex-1">
                  <CardTitle className="text-lg">Data Privacy, Security & Disclaimers</CardTitle>
                  <CardDescription>Important information about data handling and compliance</CardDescription>
                </div>
                {openSections.privacy ? <ChevronDown className="w-5 h-5 text-muted-foreground" /> : <ChevronRight className="w-5 h-5 text-muted-foreground" />}
              </CardHeader>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <CardContent className="space-y-5 text-sm text-foreground leading-relaxed">
                <div>
                  <h4 className="font-bold text-primary uppercase tracking-wider text-xs mb-2">Personal Information in Parsed Documents</h4>
                  <p>
                    When you upload or paste insurance estimates, those documents may contain <strong>personally identifiable information (PII)</strong> such 
                    as homeowner names, addresses, phone numbers, email addresses, policy numbers, and claim numbers.
                  </p>
                  <ul className="list-disc pl-5 space-y-1 mt-2">
                    <li>Prism extracts and stores this data only to populate your estimates and proposals.</li>
                    <li>This data is stored in your company's secure, isolated database environment.</li>
                    <li>Only users within your company can access your estimates — other platform users cannot see your data.</li>
                    <li>You are responsible for ensuring you have proper authorization to upload and process documents containing third-party PII.</li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-bold text-primary uppercase tracking-wider text-xs mb-2">Data Retention & Best Practices</h4>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>Delete estimates and proposals you no longer need to minimize stored PII.</li>
                    <li>Do not share your login credentials with unauthorized individuals.</li>
                    <li>Company administrators can manage user access and remove users as needed.</li>
                    <li>Exported PDFs are generated locally in your browser — they are not stored on our servers.</li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-bold text-primary uppercase tracking-wider text-xs mb-2">Platform Disclaimers</h4>
                  <div className="bg-muted border border-border rounded-lg p-4 space-y-3">
                    <p className="text-xs">
                      <strong>No Legal or Coverage Advice:</strong> Prism is an independent tool and does not provide legal, insurance, or coverage advice. 
                      All outputs are for informational purposes only. Always verify numbers and coverage determinations against carrier documentation and consult 
                      with licensed professionals.
                    </p>
                    <p className="text-xs">
                       <strong>No Carrier Affiliation:</strong> Prism is not affiliated with, endorsed by, or connected to any insurance carrier, adjusting firm, 
                       or third-party administrator. References to carriers within the platform are for organizational purposes only.
                    </p>
                    <p className="text-xs">
                      <strong>Accuracy Disclaimer:</strong> While Prism strives for accurate parsing and calculations, automated extraction from PDF documents 
                      may occasionally produce errors. Users are responsible for reviewing and verifying all extracted data before relying on it for business decisions.
                    </p>
                    <p className="text-xs">
                      <strong>Data Responsibility:</strong> By using Prism, you acknowledge that you are responsible for the data you upload, the accuracy of 
                      the information you enter, and compliance with all applicable data protection laws and regulations in your jurisdiction.
                    </p>
                  </div>
                </div>
              </CardContent>
            </CollapsibleContent>
          </Collapsible>
        </Card>

        {/* Data Purge Tool — Master Admin only */}
        {userId && isMasterAdmin && <DataPurgeManager userId={userId} />}
      </div>
    </div>
  );
};
