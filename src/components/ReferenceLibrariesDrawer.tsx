import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Scale, Search, ShieldCheck, X } from 'lucide-react';
import { frameworkData } from '../data/frameworkData';
import { RISK_BAND_TOKENS } from '../utils/riskStyles';
import type { RiskRatingBand } from '../types/riskFramework';

type LibraryTab = 'controls' | 'risks' | 'guide';

interface ReferenceLibrariesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: LibraryTab;
}

export function ReferenceLibrariesDrawer({
  isOpen,
  onClose,
  initialTab = 'controls',
}: ReferenceLibrariesDrawerProps) {
  const [activeTab, setActiveTab] = useState<LibraryTab>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [controlTypeFilter, setControlTypeFilter] = useState<string>('All');

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleSwitchTab = (tab: LibraryTab) => {
    setActiveTab(tab);
    setSearchQuery('');
    setCategoryFilter('All');
    setControlTypeFilter('All');
  };

  const controlCategories = useMemo(() => {
    const unique = new Set(frameworkData.controlLibrary.map((c) => c.category));
    return ['All', ...Array.from(unique)];
  }, []);

  const riskCategories = useMemo(() => {
    const unique = new Set(frameworkData.riskLibrary.map((r) => r.category));
    return ['All', ...Array.from(unique)];
  }, []);

  const filteredControls = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return frameworkData.controlLibrary.filter((ctrl) => {
      if (categoryFilter !== 'All' && ctrl.category !== categoryFilter) {
        return false;
      }
      if (controlTypeFilter !== 'All' && ctrl.type !== controlTypeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        ctrl.controlId.toLowerCase().includes(q) ||
        ctrl.controlName.toLowerCase().includes(q) ||
        ctrl.controlDescription.toLowerCase().includes(q) ||
        ctrl.category.toLowerCase().includes(q) ||
        ctrl.dctTrustControlId.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, categoryFilter, controlTypeFilter]);

  const filteredRisks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return frameworkData.riskLibrary.filter((risk) => {
      if (categoryFilter !== 'All' && risk.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        risk.riskId.toLowerCase().includes(q) ||
        risk.riskName.toLowerCase().includes(q) ||
        risk.riskDescription.toLowerCase().includes(q) ||
        risk.category.toLowerCase().includes(q) ||
        risk.ermCategory.toLowerCase().includes(q) ||
        risk.trigger.toLowerCase().includes(q) ||
        risk.nistAiRmfRef.toLowerCase().includes(q) ||
        risk.stage.toLowerCase().includes(q) ||
        risk.suggestedControls.join(' ').toLowerCase().includes(q)
      );
    });
  }, [searchQuery, categoryFilter]);

  if (!isOpen) return null;

  const { scoringRules, frameworkMetadata } = frameworkData;
  const bandOrder: RiskRatingBand[] = ['Extreme', 'High', 'Medium', 'Low'];

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reference-libraries-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#16181D]/45 backdrop-blur-[1px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over panel */}
      <aside className="relative z-10 w-full max-w-[960px] h-full bg-[#F6F7F9] border-l border-[#E4E7EC] flex flex-col shadow-[0_8px_28px_rgba(22,24,29,0.18)]">
        {/* Obsidian Focal Header with Sovereign Gold 3px rule */}
        <div className="bg-[#1A1C21] text-white shrink-0">
          <div className="h-[3px] w-full bg-[#E5A91A]" aria-hidden="true" />
          <div className="px-6 py-4 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#E5A91A]">
                Framework Reference
              </p>
              <h2
                id="reference-libraries-title"
                className="text-lg font-bold tracking-tight text-white mt-0.5"
              >
                Reference Libraries
              </h2>
              <p className="text-xs text-[#CBD5E1] mt-1">
                {frameworkMetadata.governingInstrument} · Framework v
                {frameworkMetadata.frameworkVersion}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Reference Libraries"
              className="p-2 rounded-lg text-[#CBD5E1] hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A91A]"
            >
              <X className="w-5 h-5" aria-hidden={true} />
            </button>
          </div>
        </div>

        {/* Drawer Tab Bar */}
        <div
          role="tablist"
          aria-label="Reference library sections"
          className="bg-white border-b border-[#E4E7EC] px-6 flex items-center gap-1 shrink-0 overflow-x-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'controls'}
            onClick={() => handleSwitchTab('controls')}
            className={
              activeTab === 'controls'
                ? 'inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold text-[#1B52AA] border-b-[3px] border-[#1B52AA] bg-[#DCE7FB]/40 whitespace-nowrap shrink-0 cursor-pointer'
                : 'inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-[#4B5563] hover:text-[#16181D] hover:bg-[#F6F7F9] border-b-[3px] border-transparent whitespace-nowrap shrink-0 cursor-pointer transition-colors'
            }
          >
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden={true} />
            <span>
              Control Library{' '}
              <span className="font-mono-num text-xs">
                ({frameworkData.controlLibrary.length})
              </span>
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'risks'}
            onClick={() => handleSwitchTab('risks')}
            className={
              activeTab === 'risks'
                ? 'inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold text-[#1B52AA] border-b-[3px] border-[#1B52AA] bg-[#DCE7FB]/40 whitespace-nowrap shrink-0 cursor-pointer'
                : 'inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-[#4B5563] hover:text-[#16181D] hover:bg-[#F6F7F9] border-b-[3px] border-transparent whitespace-nowrap shrink-0 cursor-pointer transition-colors'
            }
          >
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden={true} />
            <span>
              Risk Library{' '}
              <span className="font-mono-num text-xs">
                ({frameworkData.riskLibrary.length})
              </span>
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'guide'}
            onClick={() => handleSwitchTab('guide')}
            className={
              activeTab === 'guide'
                ? 'inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold text-[#1B52AA] border-b-[3px] border-[#1B52AA] bg-[#DCE7FB]/40 whitespace-nowrap shrink-0 cursor-pointer'
                : 'inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-[#4B5563] hover:text-[#16181D] hover:bg-[#F6F7F9] border-b-[3px] border-transparent whitespace-nowrap shrink-0 cursor-pointer transition-colors'
            }
          >
            <Scale className="w-4 h-4 shrink-0" aria-hidden={true} />
            <span>Scoring Guide</span>
          </button>
        </div>

        {/* Search & Filter Toolbar (Control Library & Risk Library) */}
        {activeTab !== 'guide' && (
          <div className="bg-white border-b border-[#E4E7EC] px-6 py-3.5 flex flex-col sm:flex-row sm:items-center gap-3 shrink-0">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden={true}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label={
                  activeTab === 'controls'
                    ? 'Search Control Library'
                    : 'Search Risk Library'
                }
                placeholder={
                  activeTab === 'controls'
                    ? 'Search by Control ID (e.g. C-021), name, category, or description...'
                    : 'Search by Risk ID, name, trigger (e.g. GENAI), NIST ref, or control...'
                }
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#F6F7F9] border border-[#E4E7EC] rounded-lg text-[#16181D] placeholder:text-[#667085] focus:outline-none focus:border-[#1B52AA] focus:bg-white transition-colors"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-2 text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] focus:outline-none focus:border-[#1B52AA] cursor-pointer"
              >
                {(activeTab === 'controls'
                  ? controlCategories
                  : riskCategories
                ).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'All' ? 'All Categories' : cat}
                  </option>
                ))}
              </select>

              {activeTab === 'controls' && (
                <select
                  aria-label="Filter by control type"
                  value={controlTypeFilter}
                  onChange={(e) => setControlTypeFilter(e.target.value)}
                  className="px-3 py-2 text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] focus:outline-none focus:border-[#1B52AA] cursor-pointer"
                >
                  <option value="All">All Types</option>
                  <option value="Preventive">Preventive</option>
                  <option value="Detective">Detective</option>
                  <option value="Corrective">Corrective</option>
                </select>
              )}
            </div>
          </div>
        )}

        {/* Drawer Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {activeTab === 'controls' && (
            <>
              <div className="flex items-center justify-between text-xs text-[#667085]">
                <span>
                  Showing{' '}
                  <strong className="font-mono-num text-[#16181D]">
                    {filteredControls.length}
                  </strong>{' '}
                  of{' '}
                  <strong className="font-mono-num text-[#16181D]">
                    {frameworkData.controlLibrary.length}
                  </strong>{' '}
                  DCT AI controls (read-only reference)
                </span>
                {(searchQuery ||
                  categoryFilter !== 'All' ||
                  controlTypeFilter !== 'All') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setCategoryFilter('All');
                      setControlTypeFilter('All');
                    }}
                    className="text-[#1B52AA] hover:text-[#143F85] font-semibold cursor-pointer"
                  >
                    Clear filters
                  </button>
                )}
              </div>

              <div className="bg-white border border-[#E4E7EC] rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-[#1A1C21] text-white font-semibold text-xs">
                        <th className="py-3 px-4 whitespace-nowrap">ID</th>
                        <th className="py-3 px-4">Control & Description</th>
                        <th className="py-3 px-4 whitespace-nowrap">Category</th>
                        <th className="py-3 px-4 whitespace-nowrap">Type</th>
                        <th className="py-3 px-4 whitespace-nowrap">Max Eff.</th>
                        <th className="py-3 px-4 whitespace-nowrap">Effort</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E4E7EC]">
                      {filteredControls.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="py-10 px-4 text-center text-sm text-[#667085]"
                          >
                            No controls match your search criteria.
                          </td>
                        </tr>
                      ) : (
                        filteredControls.map((ctrl) => (
                          <tr
                            key={ctrl.controlId}
                            className="hover:bg-[#F6F7F9]/80 transition-colors align-top"
                          >
                            <td className="py-3.5 px-4 font-mono-num font-semibold text-[#1B52AA] whitespace-nowrap">
                              {ctrl.controlId}
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="font-semibold text-[#16181D]">
                                {ctrl.controlName}
                              </div>
                              <p className="text-xs text-[#525866] mt-1 leading-relaxed">
                                {ctrl.controlDescription}
                              </p>
                              {ctrl.dctTrustControlId && (
                                <p className="text-[11px] font-mono-num text-[#667085] mt-1">
                                  Trust Ref: {ctrl.dctTrustControlId}
                                </p>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-xs text-[#344054] whitespace-nowrap">
                              {ctrl.category}
                            </td>
                            <td className="py-3.5 px-4 text-xs font-medium text-[#344054] whitespace-nowrap">
                              {ctrl.type}
                            </td>
                            <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                              <span
                                className={
                                  ctrl.maxEffectiveness === 'High'
                                    ? 'font-semibold text-[#157F52]'
                                    : ctrl.maxEffectiveness === 'Medium'
                                      ? 'font-semibold text-[#1B52AA]'
                                      : 'font-semibold text-[#9A6B06]'
                                }
                              >
                                {ctrl.maxEffectiveness}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-xs text-[#525866] whitespace-nowrap">
                              {ctrl.implementationEffort}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {activeTab === 'risks' && (
            <>
              <div className="flex items-center justify-between text-xs text-[#667085]">
                <span>
                  Showing{' '}
                  <strong className="font-mono-num text-[#16181D]">
                    {filteredRisks.length}
                  </strong>{' '}
                  of{' '}
                  <strong className="font-mono-num text-[#16181D]">
                    {frameworkData.riskLibrary.length}
                  </strong>{' '}
                  framework library risks (plus 48 system-type Question Bank
                  entries)
                </span>
                {(searchQuery || categoryFilter !== 'All') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setCategoryFilter('All');
                    }}
                    className="text-[#1B52AA] hover:text-[#143F85] font-semibold cursor-pointer"
                  >
                    Clear filters
                  </button>
                )}
              </div>

              <div className="bg-white border border-[#E4E7EC] rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-[#1A1C21] text-white font-semibold text-xs">
                        <th className="py-3 px-4 whitespace-nowrap">Risk ID</th>
                        <th className="py-3 px-4">Risk & Assessment Prompt</th>
                        <th className="py-3 px-4 whitespace-nowrap">
                          Category / ERM
                        </th>
                        <th className="py-3 px-4 whitespace-nowrap">Trigger</th>
                        <th className="py-3 px-4 whitespace-nowrap">
                          Suggested Controls
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E4E7EC]">
                      {filteredRisks.length === 0 ? (
                        <tr>
                          <td
                            colSpan={5}
                            className="py-10 px-4 text-center text-sm text-[#667085]"
                          >
                            No library risks match your search criteria.
                          </td>
                        </tr>
                      ) : (
                        filteredRisks.map((risk) => (
                          <tr
                            key={risk.riskId}
                            className="hover:bg-[#F6F7F9]/80 transition-colors align-top"
                          >
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <div className="font-mono-num font-semibold text-xs text-[#1B52AA]">
                                {risk.riskId}
                              </div>
                              <div className="text-[11px] font-mono-num text-[#667085] mt-1">
                                {risk.nistAiRmfRef}
                              </div>
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="font-semibold text-[#16181D]">
                                {risk.riskName}
                              </div>
                              <p className="text-xs text-[#525866] mt-1 leading-relaxed">
                                {risk.riskDescription}
                              </p>
                              <p className="text-xs text-[#344054] mt-1.5 pt-1.5 border-t border-[#EEF0F4]">
                                <span className="font-semibold text-[#667085]">
                                  Check:{' '}
                                </span>
                                {risk.assessmentQuestion}
                              </p>
                            </td>
                            <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                              <div className="font-medium text-[#16181D]">
                                {risk.category}
                              </div>
                              <div className="text-[#667085] mt-0.5">
                                ERM: {risk.ermCategory}
                              </div>
                              <div className="text-[#667085] mt-0.5 max-w-[160px] truncate" title={risk.stage}>
                                {risk.stage}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 font-mono-num text-xs font-semibold text-[#9A6B06] whitespace-nowrap">
                              {risk.trigger}
                            </td>
                            <td className="py-3.5 px-4 font-mono-num text-xs text-[#344054] whitespace-nowrap">
                              {risk.suggestedControls.join(', ')}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {activeTab === 'guide' && (
            <div className="space-y-5">
              {/* Rating Bands & Required Governance Response */}
              <section className="bg-white border border-[#E4E7EC] rounded-xl overflow-hidden">
                <div className="h-[3px] w-full bg-[#1B52AA]" aria-hidden="true" />
                <div className="p-5 space-y-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9A6B06]">
                      DCT-ERM-PY-001 Matrix Bands
                    </p>
                    <h3 className="text-base font-bold text-[#16181D] mt-0.5">
                      Risk Rating Bands & Required Response
                    </h3>
                  </div>
                  <div className="overflow-x-auto border border-[#E4E7EC] rounded-lg">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="bg-[#1A1C21] text-white text-xs font-semibold">
                          <th className="py-2.5 px-4 whitespace-nowrap">Band</th>
                          <th className="py-2.5 px-4 whitespace-nowrap">
                            Score Range
                          </th>
                          <th className="py-2.5 px-4 whitespace-nowrap">
                            Action Priority
                          </th>
                          <th className="py-2.5 px-4">Required Governance Response</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E4E7EC]">
                        {scoringRules.ratingBandDetails.map((detail) => {
                          const token = RISK_BAND_TOKENS[detail.band];
                          const priority =
                            scoringRules.stage2Scoring.priorityMapping[detail.band];
                          return (
                            <tr key={detail.band}>
                              <td
                                className={`py-3 px-4 font-semibold whitespace-nowrap border-r border-white/60 ${token.softSurfaceClass}`}
                              >
                                {detail.band}
                              </td>
                              <td className="py-3 px-4 font-mono-num font-semibold text-[#16181D] whitespace-nowrap">
                                {detail.range}
                              </td>
                              <td className="py-3 px-4 text-xs font-semibold text-[#344054] whitespace-nowrap">
                                {priority}
                              </td>
                              <td className="py-3 px-4 text-xs text-[#525866] leading-relaxed">
                                {detail.requiredResponse}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>

              {/* Likelihood & Impact 1-5 Scales */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <section className="bg-white border border-[#E4E7EC] rounded-xl p-5 space-y-3">
                  <h3 className="text-base font-bold text-[#16181D]">
                    Likelihood Scale (1–5)
                  </h3>
                  <div className="divide-y divide-[#EEF0F4]">
                    {scoringRules.likelihoodScale.map((item) => (
                      <div
                        key={item.score}
                        className="py-2.5 flex items-start gap-3"
                      >
                        <span className="font-mono-num font-bold text-sm text-[#1B52AA] w-5 shrink-0">
                          {item.score}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#16181D]">
                            {item.label}
                          </div>
                          <p className="text-xs text-[#525866] mt-0.5 leading-relaxed">
                            {item.definition}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="bg-white border border-[#E4E7EC] rounded-xl p-5 space-y-3">
                  <h3 className="text-base font-bold text-[#16181D]">
                    Impact Scale (1–5)
                  </h3>
                  <div className="divide-y divide-[#EEF0F4]">
                    {scoringRules.impactScale.map((item) => (
                      <div
                        key={item.score}
                        className="py-2.5 flex items-start gap-3"
                      >
                        <span className="font-mono-num font-bold text-sm text-[#1B52AA] w-5 shrink-0">
                          {item.score}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#16181D]">
                            {item.label}
                          </div>
                          <p className="text-xs text-[#525866] mt-0.5 leading-relaxed">
                            {item.definition}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {/* Residual Reduction Factors */}
              <section className="bg-white border border-[#E4E7EC] rounded-xl p-5 space-y-3">
                <div>
                  <h3 className="text-base font-bold text-[#16181D]">
                    Residual Reduction Factors
                  </h3>
                  <p className="text-xs text-[#525866] mt-0.5">
                    Inherent Score ={' '}
                    <span className="font-mono-num text-[#16181D]">
                      Likelihood × Impact
                    </span>{' '}
                    · Residual Score ={' '}
                    <span className="font-mono-num text-[#16181D]">
                      max(1, round(Inherent × Factor))
                    </span>
                  </p>
                </div>

                <div className="overflow-x-auto border border-[#E4E7EC] rounded-lg">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-[#1A1C21] text-white text-xs font-semibold">
                        <th className="py-2.5 px-4">Implementation Status</th>
                        <th className="py-2.5 px-4 text-right">
                          High Effectiveness
                        </th>
                        <th className="py-2.5 px-4 text-right">
                          Medium Effectiveness
                        </th>
                        <th className="py-2.5 px-4 text-right">
                          Low Effectiveness
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E4E7EC]">
                      {(
                        [
                          'Implemented',
                          'Partially Implemented',
                          'Planned',
                          'None',
                        ] as const
                      ).map((status) => {
                        const row =
                          scoringRules.stage2Scoring.residualReductionFactors[
                            status
                          ];
                        return (
                          <tr key={status} className="hover:bg-[#F6F7F9]/80">
                            <td className="py-2.5 px-4 font-semibold text-[#16181D]">
                              {status}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono-num font-semibold text-[#157F52]">
                              {row.High.toFixed(1)}×
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono-num font-semibold text-[#1B52AA]">
                              {row.Medium.toFixed(1)}×
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono-num font-semibold text-[#9A6B06]">
                              {row.Low.toFixed(1)}×
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Stage 1 & Confirmed Tier Roll-up Rules */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <section className="bg-white border border-[#E4E7EC] rounded-xl p-5 space-y-3">
                  <h3 className="text-base font-bold text-[#16181D]">
                    Stage 1 Provisional Tier Rules
                  </h3>
                  <div className="space-y-2 text-xs text-[#525866] leading-relaxed">
                    <p>
                      <strong className="text-[#B42318]">Extreme Override: </strong>
                      {scoringRules.stage1ProvisionalTier.overrides.extremeCondition}
                    </p>
                    <p>
                      <strong className="text-[#9A6B06]">High Override: </strong>
                      {scoringRules.stage1ProvisionalTier.overrides.highCondition}
                    </p>
                    <p>
                      <strong className="text-[#16181D]">Score Bands: </strong>
                      High ≥{' '}
                      <span className="font-mono-num">
                        {scoringRules.stage1ProvisionalTier.scoreThresholds.highMin}
                      </span>{' '}
                      · Medium{' '}
                      <span className="font-mono-num">
                        {scoringRules.stage1ProvisionalTier.scoreThresholds.mediumMin}–
                        {scoringRules.stage1ProvisionalTier.scoreThresholds.highMin -
                          1}
                      </span>{' '}
                      · Low ≤{' '}
                      <span className="font-mono-num">
                        {scoringRules.stage1ProvisionalTier.scoreThresholds.lowMax}
                      </span>
                    </p>
                    <p>
                      <strong className="text-[#1B52AA]">Backstop: </strong>
                      {scoringRules.stage1ProvisionalTier.backstop.rule}
                    </p>
                  </div>
                </section>

                <section className="bg-white border border-[#E4E7EC] rounded-xl p-5 space-y-3">
                  <h3 className="text-base font-bold text-[#16181D]">
                    Confirmed Tier Roll-Up (Never Averaged)
                  </h3>
                  <div className="divide-y divide-[#EEF0F4] text-xs">
                    {(['Not assessed', ...bandOrder] as const).map((tier) => (
                      <div
                        key={tier}
                        className="py-2 flex items-start justify-between gap-3"
                      >
                        <span className="font-semibold text-[#16181D] whitespace-nowrap">
                          {tier}
                        </span>
                        <span className="text-[#525866] text-right">
                          {scoringRules.stage2Scoring.confirmedTierRollUp[tier]}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {/* Treatment Options */}
              <section className="bg-white border border-[#E4E7EC] rounded-xl p-5 space-y-3">
                <h3 className="text-base font-bold text-[#16181D]">
                  Treatment Options (DCT-ERM-PY-001)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {scoringRules.treatmentOptions.map((opt) => (
                    <div
                      key={opt.option}
                      className="p-3.5 rounded-lg bg-[#F6F7F9] border border-[#E4E7EC]"
                    >
                      <div className="text-sm font-semibold text-[#16181D]">
                        {opt.option}
                      </div>
                      <p className="text-xs text-[#525866] mt-1 leading-relaxed">
                        {opt.definition}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
