import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  AlertCircle,
  ArrowDownUp,
  ArrowRight,
  Blocks,
  Check,
  ChevronLeft,
  ChevronRight,
  Clipboard,
  Copy,
  Database,
  ExternalLink,
  FileText,
  Hash,
  LoaderCircle,
  Network,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react'
import { api } from '@/lib/api'
import type {
  BlockchainBlockRecord,
  BlockchainTransactionBase,
  BlockchainTransactionRecord,
  TrustStatusApiRecord,
} from '@/lib/api'
import type { NavItemId } from '@/types'

const EXPLORER_LIMIT = 100
const PAGE_SIZE = 10

type ExplorerTab = 'transactions' | 'blocks'
type TypeFilter = 'ALL' | 'BOOKING' | 'BAGGAGE' | 'OTHER'

interface BlockchainExplorerPageProps {
  onNavigate: (destination: Extract<NavItemId, 'bookings' | 'baggage'>) => void
  travelerTransactionIds?: string[] | null
  onClearTravelerFilter?: () => void
}

function formatDate(timestamp: string): string {
  const date = new Date(timestamp)
  return Number.isNaN(date.getTime()) ? timestamp : new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function shortHash(hash: string, start = 12, end = 8): string {
  if (hash.length <= start + end + 3) return hash
  return `${hash.slice(0, start)}…${hash.slice(-end)}`
}

function safePayload(payload: string): { formatted: string; parsed: boolean } {
  try {
    const value: unknown = JSON.parse(payload)
    return { formatted: JSON.stringify(value, null, 2), parsed: true }
  } catch {
    return { formatted: payload, parsed: false }
  }
}

function transactionReferencesPresent(transaction: BlockchainTransactionRecord): boolean {
  return Boolean(
    transaction.hash.trim()
    && transaction.blockNumber
    && transaction.block
    && transaction.block.blockNumber === transaction.blockNumber
    && transaction.block.blockHash === transaction.blockHash
    && transaction.block.blockHash.trim()
    && transaction.block.previousHash.trim(),
  )
}

function blockReferencesPresent(block: BlockchainBlockRecord): boolean {
  const hasPreviousReference = block.blockNumber === 1
    ? block.previousHash === 'GENESIS'
    : block.previousHash.trim().length > 0
  return Boolean(
    block.blockNumber > 0
    && block.blockHash.trim()
    && hasPreviousReference
    && block.transactions.every((transaction) => transaction.blockNumber === block.blockNumber && transaction.blockHash === block.blockHash),
  )
}

export default function BlockchainExplorerPage({ onNavigate, travelerTransactionIds = null, onClearTravelerFilter }: BlockchainExplorerPageProps) {
  const [blocks, setBlocks] = useState<BlockchainBlockRecord[]>([])
  const [transactions, setTransactions] = useState<BlockchainTransactionRecord[]>([])
  const [trust, setTrust] = useState<TrustStatusApiRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [hasLoaded, setHasLoaded] = useState(false)
  const hasLoadedRef = useRef(false)
  const [loadError, setLoadError] = useState('')
  const [activeTab, setActiveTab] = useState<ExplorerTab>('transactions')
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [entityFilter, setEntityFilter] = useState('ALL')
  const [transactionPage, setTransactionPage] = useState(1)
  const [blockPage, setBlockPage] = useState(1)
  const [selectedBlock, setSelectedBlock] = useState<BlockchainBlockRecord | null>(null)
  const [selectedTransaction, setSelectedTransaction] = useState<BlockchainTransactionRecord | null>(null)
  const [transactionLoading, setTransactionLoading] = useState(false)
  const [detailError, setDetailError] = useState('')

  const loadLedger = useCallback(async () => {
    if (hasLoadedRef.current) setRefreshing(true)
    else setLoading(true)
    setLoadError('')
    try {
      const [blockResponse, transactionResponse, trustResponse] = await Promise.all([
        api.blockchain.blocks(EXPLORER_LIMIT),
        api.blockchain.transactions(EXPLORER_LIMIT),
        api.trustStatus(),
      ])
      if (!blockResponse.data || !transactionResponse.data) {
        throw new Error('The blockchain API returned an incomplete ledger response.')
      }
      setBlocks(blockResponse.data)
      setTransactions(transactionResponse.data)
      setTrust(trustResponse)
      setBlockPage(1)
      setTransactionPage(1)
      setHasLoaded(true)
      hasLoadedRef.current = true
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Unable to load blockchain records.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => { void loadLedger() }, [loadLedger])

  const transactionTypes = useMemo(() => new Set(transactions.map((transaction) => transaction.type)), [transactions])
  const entityTypes = useMemo(() => [...new Set(transactions.map((transaction) => transaction.entityType))].sort(), [transactions])
  const statuses = useMemo(() => [...new Set(transactions.map((transaction) => transaction.status))].sort(), [transactions])

  const filteredTransactions = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    const travelerIds = travelerTransactionIds === null ? null : new Set(travelerTransactionIds)
    return transactions.filter((transaction) => {
      if (travelerIds && !travelerIds.has(transaction.transactionId)) return false
      const matchesSearch = !query || [transaction.transactionId, transaction.entityId, transaction.type, transaction.hash]
        .some((value) => value.toLocaleLowerCase().includes(query))
      const matchesType = typeFilter === 'ALL'
        || (typeFilter === 'BOOKING' && transaction.type.startsWith('BOOKING_'))
        || (typeFilter === 'BAGGAGE' && transaction.type.startsWith('BAGGAGE_'))
        || (typeFilter === 'OTHER' && !transaction.type.startsWith('BOOKING_') && !transaction.type.startsWith('BAGGAGE_'))
      const matchesStatus = statusFilter === 'ALL' || transaction.status === statusFilter
      const matchesEntity = entityFilter === 'ALL' || transaction.entityType === entityFilter
      return matchesSearch && matchesType && matchesStatus && matchesEntity
    })
  }, [transactions, search, typeFilter, statusFilter, entityFilter, travelerTransactionIds])

  const transactionPageCount = Math.max(1, Math.ceil(filteredTransactions.length / PAGE_SIZE))
  const blockPageCount = Math.max(1, Math.ceil(blocks.length / PAGE_SIZE))
  const currentTransactions = filteredTransactions.slice((transactionPage - 1) * PAGE_SIZE, transactionPage * PAGE_SIZE)
  const currentBlocks = blocks.slice((blockPage - 1) * PAGE_SIZE, blockPage * PAGE_SIZE)

  function updateSearch(value: string) {
    setSearch(value)
    setTransactionPage(1)
  }

  function updateTypeFilter(value: TypeFilter) {
    setTypeFilter(value)
    setTransactionPage(1)
  }

  function updateStatusFilter(value: string) {
    setStatusFilter(value)
    setTransactionPage(1)
  }

  function updateEntityFilter(value: string) {
    setEntityFilter(value)
    setTransactionPage(1)
  }

  async function openTransaction(transaction: BlockchainTransactionBase | BlockchainTransactionRecord) {
    setSelectedBlock(null)
    setSelectedTransaction(null)
    setDetailError('')
    setTransactionLoading(true)
    try {
      const response = await api.blockchain.transactionById(transaction.transactionId)
      if (!response.data) throw new Error('Transaction details were not returned by the API.')
      setSelectedTransaction(response.data)
    } catch (error) {
      setDetailError(error instanceof Error ? error.message : 'Could not load transaction details.')
      setSelectedTransaction('block' in transaction ? transaction as BlockchainTransactionRecord : null)
    } finally {
      setTransactionLoading(false)
    }
  }

  const confirmedFromPage = transactions.filter((transaction) => transaction.status === 'CONFIRMED').length

  return (
    <div className="mx-auto max-w-[1500px] space-y-6 p-5 sm:p-6 lg:p-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-600">Ledger audit</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Blockchain Explorer</h1>
          <p className="mt-1 text-sm text-slate-500">Read-only records from the TrustTravel prototype ledger.</p>
        </div>
        <button
          type="button"
          onClick={() => void loadLedger()}
          disabled={loading || refreshing}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
        >
          {refreshing || loading ? <LoaderCircle size={16} className="animate-spin" /> : <RefreshCw size={16} />}
          {refreshing || loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </header>

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <MetricCard label="Total Blocks" value={trust?.blocks ?? '—'} icon={<Blocks size={18} />} tone="blue" />
        <MetricCard label="Total Transactions" value={trust?.transactions ?? '—'} icon={<Activity size={18} />} tone="violet" />
        <MetricCard label="Confirmed Transactions" value={trust?.confirmedTransactions ?? '—'} icon={<ShieldCheck size={18} />} tone="green" />
        <MetricCard
          label="Network Status"
          value={trust?.status ?? '—'}
          detail={trust ? `${trust.network} · ${trust.blockchain}` : undefined}
          icon={<Network size={18} />}
          tone={trust?.status.toLowerCase() === 'operational' ? 'green' : 'amber'}
        />
      </section>

      {loadError && hasLoaded && (
        <div role="alert" className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-start gap-2"><AlertCircle size={16} className="mt-0.5 shrink-0" /> Refresh failed: {loadError}. Showing the last loaded records.</span>
          <button type="button" onClick={() => void loadLedger()} className="font-semibold underline underline-offset-2">Retry</button>
        </div>
      )}

      <section className="rounded-xl border border-sky-200 bg-sky-50 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 rounded-lg bg-white p-2 text-sky-700"><Database size={17} /></div>
          <div>
            <h2 className="text-sm font-semibold text-sky-950">Prototype Ledger architecture</h2>
            <p className="mt-1 max-w-5xl text-sm leading-6 text-sky-900">
              TrustTravel currently uses a database-backed hash-linked prototype ledger. Transactions are cryptographically hashed and linked to previous blocks. A decentralized multi-node consensus network is not currently deployed.
            </p>
            {trust && (
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-sky-800">
                <span>Storage: {trust.database}</span>
                <span aria-hidden="true">·</span>
                {trust.latestBlock ? (
                  <>
                    <span>Latest block #{trust.latestBlock.blockNumber} · {formatDate(trust.latestBlock.timestamp)}</span>
                    <HashValue value={trust.latestBlock.blockHash} />
                  </>
                ) : <span>Latest block: none recorded</span>}
              </div>
            )}
          </div>
        </div>
      </section>

      {loading && !hasLoaded ? (
        <LoadingPanel />
      ) : loadError && !hasLoaded ? (
        <ErrorPanel message={loadError} onRetry={() => void loadLedger()} />
      ) : (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-5">
            <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
              <TabButton active={activeTab === 'transactions'} onClick={() => setActiveTab('transactions')}>
                <ArrowDownUp size={15} /> Transactions <span className="tab-count">{trust?.transactions ?? transactions.length}</span>
              </TabButton>
              <TabButton active={activeTab === 'blocks'} onClick={() => setActiveTab('blocks')}>
                <Blocks size={15} /> Blocks <span className="tab-count">{trust?.blocks ?? blocks.length}</span>
              </TabButton>
            </div>
            {activeTab === 'transactions' && (
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                {travelerTransactionIds !== null && <>
                  <span className="rounded-full bg-brand-50 px-2.5 py-1 font-semibold text-brand-700">Traveler-linked records</span>
                  <button type="button" onClick={onClearTravelerFilter} className="font-semibold text-brand-700 underline underline-offset-2">Show all records</button>
                </>}
                <span>{filteredTransactions.length} shown · {confirmedFromPage} confirmed in loaded records</span>
              </div>
            )}
          </div>

          {activeTab === 'transactions' ? (
            <>
              <div className="grid gap-3 border-b border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2 xl:grid-cols-[minmax(230px,1.5fr)_repeat(3,minmax(140px,1fr))]">
                <label className="relative block">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => updateSearch(event.target.value)}
                    placeholder="Search ID, entity, type, hash…"
                    aria-label="Search transactions"
                    className="min-h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                  />
                </label>
                <FilterSelect label="Transaction type" value={typeFilter} onChange={(value) => updateTypeFilter(value as TypeFilter)}>
                  <option value="ALL">All types</option>
                  {transactionTypesHasBooking(transactionTypes) && <option value="BOOKING">Booking-related</option>}
                  {transactionTypesHasBaggage(transactionTypes) && <option value="BAGGAGE">Baggage-related</option>}
                  {hasOtherTransactionType(transactionTypes) && <option value="OTHER">Other</option>}
                </FilterSelect>
                <FilterSelect label="Transaction status" value={statusFilter} onChange={updateStatusFilter}>
                  <option value="ALL">All statuses</option>
                  {statuses.map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}
                </FilterSelect>
                <FilterSelect label="Entity type" value={entityFilter} onChange={updateEntityFilter}>
                  <option value="ALL">All entities</option>
                  {entityTypes.map((entityType) => <option key={entityType} value={entityType}>{entityType}</option>)}
                </FilterSelect>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-[980px] w-full text-left text-sm">
                  <thead className="bg-white text-[11px] uppercase tracking-wide text-slate-500">
                    <tr className="border-b border-slate-200">
                      <th className="px-4 py-3 font-semibold">Transaction ID</th>
                      <th className="px-4 py-3 font-semibold">Type</th>
                      <th className="px-4 py-3 font-semibold">Entity</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold">Timestamp</th>
                      <th className="px-4 py-3 font-semibold">Hash</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {currentTransactions.map((transaction) => (
                      <tr key={transaction.transactionId} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <button type="button" onClick={() => void openTransaction(transaction)} className="font-mono text-xs font-semibold text-brand-700 hover:underline">
                            {transaction.transactionId}
                          </button>
                        </td>
                        <td className="px-4 py-3"><span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700">{transaction.type}</span></td>
                        <td className="px-4 py-3">
                          <p className="text-xs font-semibold text-slate-700">{transaction.entityType}</p>
                          <p className="mt-0.5 max-w-48 truncate font-mono text-[11px] text-slate-500" title={transaction.entityId}>{transaction.entityId}</p>
                        </td>
                        <td className="px-4 py-3"><StatusPill status={transaction.status} /></td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">{formatDate(transaction.createdAt)}</td>
                        <td className="px-4 py-3"><HashValue value={transaction.hash} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {currentTransactions.length === 0 && (
                  <EmptyPanel title={transactions.length === 0 ? 'No blockchain transactions recorded yet.' : 'No transactions match these filters.'} />
                )}
              </div>
              {trust && trust.transactions > transactions.length && (
                <p className="border-t border-slate-100 px-4 py-2 text-xs text-slate-500">
                  Showing the latest {transactions.length} of {trust.transactions} transactions. Search and filters apply to the loaded records.
                </p>
              )}
              <Pagination page={transactionPage} pageCount={transactionPageCount} onChange={setTransactionPage} />
            </>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-[900px] w-full text-left text-sm">
                  <thead className="bg-white text-[11px] uppercase tracking-wide text-slate-500">
                    <tr className="border-b border-slate-200">
                      <th className="px-4 py-3 font-semibold">Block #</th>
                      <th className="px-4 py-3 font-semibold">Block Hash</th>
                      <th className="px-4 py-3 font-semibold">Previous Hash</th>
                      <th className="px-4 py-3 font-semibold">Timestamp</th>
                      <th className="px-4 py-3 font-semibold">Transactions</th>
                      <th className="px-4 py-3 font-semibold">References</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {currentBlocks.map((block) => (
                      <tr key={block.blockNumber} className="hover:bg-slate-50">
                        <td className="px-4 py-3"><button type="button" onClick={() => setSelectedBlock(block)} className="font-mono font-bold text-brand-700 hover:underline">#{block.blockNumber}</button></td>
                        <td className="px-4 py-3"><HashValue value={block.blockHash} /></td>
                        <td className="px-4 py-3"><HashValue value={block.previousHash} /></td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">{formatDate(block.timestamp)}</td>
                        <td className="px-4 py-3 text-slate-700">{block.transactions.length}</td>
                        <td className="px-4 py-3"><IntegrityPill complete={blockReferencesPresent(block)} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {blocks.length === 0 && <EmptyPanel title="No blockchain blocks recorded yet." />}
              </div>
              {trust && trust.blocks > blocks.length && (
                <p className="border-t border-slate-100 px-4 py-2 text-xs text-slate-500">
                  Showing the latest {blocks.length} of {trust.blocks} blocks.
                </p>
              )}
              <Pagination page={blockPage} pageCount={blockPageCount} onChange={setBlockPage} />
            </>
          )}
        </section>
      )}

      {selectedBlock && <BlockDetails block={selectedBlock} onClose={() => setSelectedBlock(null)} onTransaction={openTransaction} />}
      {(selectedTransaction || transactionLoading || detailError) && (
        <TransactionDetails
          transaction={selectedTransaction}
          loading={transactionLoading}
          error={detailError}
          onClose={() => { setSelectedTransaction(null); setDetailError('') }}
          onNavigate={onNavigate}
        />
      )}
    </div>
  )
}

function transactionTypesHasBooking(types: Set<string>): boolean {
  return [...types].some((type) => type.startsWith('BOOKING_'))
}

function transactionTypesHasBaggage(types: Set<string>): boolean {
  return [...types].some((type) => type.startsWith('BAGGAGE_'))
}

function hasOtherTransactionType(types: Set<string>): boolean {
  return [...types].some((type) => !type.startsWith('BOOKING_') && !type.startsWith('BAGGAGE_'))
}

function statusLabel(status: string): string {
  return status.charAt(0) + status.slice(1).toLowerCase()
}

function MetricCard({
  label,
  value,
  detail,
  icon,
  tone,
}: {
  label: string
  value: string | number
  detail?: string
  icon: React.ReactNode
  tone: 'blue' | 'violet' | 'green' | 'amber'
}) {
  const styles = {
    blue: 'bg-sky-50 text-sky-700 border-sky-100',
    violet: 'bg-violet-50 text-violet-700 border-violet-100',
    green: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    amber: 'bg-amber-50 text-amber-700 border-amber-100',
  }[tone]
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <span className={`rounded-lg border p-2 ${styles}`}>{icon}</span>
      </div>
      <p className="mt-2 truncate text-2xl font-bold capitalize text-slate-900">{value}</p>
      {detail && <p className="mt-1 truncate text-[11px] text-slate-500" title={detail}>{detail}</p>}
    </div>
  )
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 text-xs font-semibold ${active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
      {children}
    </button>
  )
}

function FilterSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  children: React.ReactNode
}) {
  return (
    <label className="block">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} aria-label={label} className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-700 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100">
        {children}
      </select>
    </label>
  )
}

function HashValue({ value }: { value: string }) {
  return (
    <div className="flex min-w-40 items-center gap-1.5">
      <code className="max-w-44 truncate font-mono text-[11px] text-slate-600" title={value}>{shortHash(value)}</code>
      <CopyButton value={value} label="Copy hash" />
    </div>
  )
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setCopyError(false)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopyError(true)
      window.setTimeout(() => setCopyError(false), 2200)
    }
  }
  return (
    <button type="button" onClick={() => void copy()} title={copyError ? 'Clipboard access unavailable' : copied ? 'Copied' : label} aria-label={copyError ? 'Clipboard access unavailable' : copied ? 'Copied' : label} className="shrink-0 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
      {copied ? <Check size={13} className="text-emerald-600" /> : copyError ? <AlertCircle size={13} className="text-amber-600" /> : <Copy size={13} />}
    </button>
  )
}

function StatusPill({ status }: { status: string }) {
  const confirmed = status.toUpperCase() === 'CONFIRMED'
  return <span className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide ${confirmed ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{status}</span>
}

function IntegrityPill({ complete }: { complete: boolean }) {
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-[10px] font-semibold ${complete ? 'bg-sky-50 text-sky-800' : 'bg-amber-50 text-amber-800'}`}>
    {complete ? <Check size={11} /> : <AlertCircle size={11} />}
    {complete ? 'References present' : 'Incomplete references'}
  </span>
}

function Pagination({ page, pageCount, onChange }: { page: number; pageCount: number; onChange: (page: number) => void }) {
  if (pageCount <= 1) return null
  return (
    <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3">
      <span className="text-xs text-slate-500">Page {page} of {pageCount}</span>
      <div className="flex gap-1">
        <button type="button" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page" className="rounded-md border border-slate-300 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40"><ChevronLeft size={16} /></button>
        <button type="button" disabled={page >= pageCount} onClick={() => onChange(page + 1)} aria-label="Next page" className="rounded-md border border-slate-300 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40"><ChevronRight size={16} /></button>
      </div>
    </div>
  )
}

function LoadingPanel() {
  return <div className="flex min-h-56 items-center justify-center rounded-2xl border border-slate-200 bg-white"><div role="status" className="flex items-center gap-2 text-sm text-slate-500"><LoaderCircle size={18} className="animate-spin" /> Loading persisted ledger records…</div></div>
}

function ErrorPanel({ message, onRetry }: { message: string; onRetry: () => void }) {
  return <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
    <AlertCircle size={24} className="mx-auto text-rose-600" />
    <p className="mt-3 font-semibold text-rose-900">Unable to load blockchain records.</p>
    <p className="mt-1 text-sm text-rose-800">{message}</p>
    <button type="button" onClick={onRetry} className="mt-4 rounded-lg bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-800">Retry</button>
  </div>
}

function EmptyPanel({ title }: { title: string }) {
  return <div className="flex min-h-36 flex-col items-center justify-center px-4 text-center text-slate-400">
    <FileText size={23} />
    <p className="mt-2 text-sm">{title}</p>
  </div>
}

function DetailShell({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return <>
    <button type="button" aria-label="Close details" onClick={onClose} className="fixed inset-0 z-40 cursor-default bg-slate-950/30" />
    <aside role="dialog" aria-modal="true" aria-label={title} className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col bg-white shadow-2xl">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <h2 className="font-semibold text-slate-900">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close details" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button>
      </div>
      <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
    </aside>
  </>
}

function HashDetail({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg border border-slate-200 p-3">
    <div className="mb-2 flex items-center justify-between gap-2">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <CopyButton value={value} label={`Copy ${label.toLowerCase()}`} />
    </div>
    <code className="block break-all font-mono text-xs leading-5 text-slate-700">{value}</code>
  </div>
}

function BlockDetails({
  block,
  onClose,
  onTransaction,
}: {
  block: BlockchainBlockRecord
  onClose: () => void
  onTransaction: (transaction: BlockchainTransactionBase) => Promise<void>
}) {
  return <DetailShell title={`Block #${block.blockNumber}`} onClose={onClose}>
    <div className="space-y-5">
      <IntegrityPill complete={blockReferencesPresent(block)} />
      <div className="grid grid-cols-2 gap-3">
        <DetailValue label="Block number" value={`#${block.blockNumber}`} />
        <DetailValue label="Nonce" value={String(block.nonce)} />
        <DetailValue label="Timestamp" value={formatDate(block.timestamp)} />
        <DetailValue label="Transaction count" value={String(block.transactions.length)} />
      </div>
      <HashDetail label="Block hash" value={block.blockHash} />
      <HashDetail label="Previous hash" value={block.previousHash} />
      <div>
        <h3 className="mb-2 text-sm font-semibold text-slate-900">Transactions in this block</h3>
        {block.transactions.length === 0 ? <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">No transactions are associated with this block.</p> : (
          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {block.transactions.map((transaction) => (
              <li key={transaction.transactionId} className="flex flex-wrap items-center justify-between gap-2 px-3 py-3">
                <div className="min-w-0">
                  <button type="button" onClick={() => void onTransaction(transaction)} className="max-w-full truncate font-mono text-xs font-semibold text-brand-700 hover:underline">{transaction.transactionId}</button>
                  <p className="mt-1 text-[11px] text-slate-500">{transaction.type} · {transaction.entityType}</p>
                </div>
                <StatusPill status={transaction.status} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  </DetailShell>
}

function TransactionDetails({
  transaction,
  loading,
  error,
  onClose,
  onNavigate,
}: {
  transaction: BlockchainTransactionRecord | null
  loading: boolean
  error: string
  onClose: () => void
  onNavigate: (destination: Extract<NavItemId, 'bookings' | 'baggage'>) => void
}) {
  const payload = transaction ? safePayload(transaction.payload) : null
  const relatedDestination = transaction?.entityType === 'BOOKING'
    ? 'bookings'
    : transaction?.entityType === 'BAGGAGE' ? 'baggage' : null
  return <DetailShell title="Transaction details" onClose={onClose}>
    {loading && <div role="status" className="flex items-center gap-2 text-sm text-slate-500"><LoaderCircle size={17} className="animate-spin" /> Loading transaction…</div>}
    {error && <div role="alert" className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{error}</div>}
    {!transaction && !loading && <p className="text-sm text-slate-500">Transaction details are unavailable.</p>}
    {transaction && (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <code className="break-all font-mono text-sm font-bold text-slate-900">{transaction.transactionId}</code>
          <StatusPill status={transaction.status} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DetailValue label="Type" value={transaction.type} />
          <DetailValue label="Entity type" value={transaction.entityType} />
          <DetailValue label="Entity ID" value={transaction.entityId} />
          <DetailValue label="Timestamp" value={formatDate(transaction.createdAt)} />
        </div>
        {relatedDestination && (
          <button type="button" onClick={() => onNavigate(relatedDestination)} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-brand-200 bg-brand-50 px-3 text-sm font-semibold text-brand-800 hover:bg-brand-100">
            <ExternalLink size={15} /> View Related Record <ArrowRight size={14} />
          </button>
        )}
        <HashDetail label="Transaction hash" value={transaction.hash} />
        <section className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900"><Clipboard size={15} /> Persisted payload</h3>
            <span className={`text-[10px] font-semibold ${payload?.parsed ? 'text-emerald-700' : 'text-amber-700'}`}>{payload?.parsed ? 'JSON' : 'Raw stored text'}</span>
          </div>
          <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-white p-3 font-mono text-[11px] leading-5 text-slate-700">{payload?.formatted ?? transaction.payload}</pre>
        </section>
        <section>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900"><Blocks size={15} /> Block reference</h3>
          {transaction.block ? (
            <div className="space-y-3 rounded-xl border border-slate-200 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-800">Block #{transaction.block.blockNumber}</span>
                <span className="text-xs text-slate-500">Nonce {transaction.block.nonce}</span>
              </div>
              <p className="text-xs text-slate-500">{formatDate(transaction.block.timestamp)}</p>
              <IntegrityPill complete={transactionReferencesPresent(transaction)} />
              <HashDetail label="Block hash" value={transaction.block.blockHash} />
              <HashDetail label="Previous block hash" value={transaction.block.previousHash} />
            </div>
          ) : (
            <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">No persisted block reference is attached to this transaction.</p>
          )}
        </section>
        <p className="flex items-start gap-2 rounded-lg bg-sky-50 p-3 text-xs leading-5 text-sky-900">
          <Hash size={14} className="mt-0.5 shrink-0" /> Integrity here reports the persisted hash and block references. This interface does not independently recompute hashes or claim network consensus.
        </p>
      </div>
    )}
  </DetailShell>
}

function DetailValue({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0 rounded-lg bg-slate-50 p-3">
    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
    <p className="mt-1 break-words text-xs font-medium text-slate-800">{value}</p>
  </div>
}
