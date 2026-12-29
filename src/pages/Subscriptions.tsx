import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Loader2, Plus, Search, MoreHorizontal, Trash2, PauseCircle, PlayCircle, Edit, ArrowDown, ArrowUp, ArrowUpDown, Mail, Landmark, PenLine } from 'lucide-react';

import { AddSubscriptionForm } from '@/components/dashboard/AddSubscriptionForm';
import BrandLogo from '@/components/dashboard/BrandLogo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

import { useSubscriptions } from '@/hooks/useSubscriptions';
import { Subscription } from '@/lib/mock-data';


function SourceBadge({ source }: { source?: string | null }) {
  if (source === 'email') {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-blue-400/80 bg-blue-500/10 border border-blue-500/20 rounded-full px-1.5 py-0.5">
        <Mail className="w-2.5 h-2.5" />
        Email
      </span>
    );
  }
  if (source === 'quiltt' || source === 'mono') {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-400/80 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-1.5 py-0.5">
        <Landmark className="w-2.5 h-2.5" />
        Bank
      </span>
    );
  }
  if (source === 'manual') {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground/60 bg-secondary/50 border border-border/40 rounded-full px-1.5 py-0.5">
        <PenLine className="w-2.5 h-2.5" />
        Manual
      </span>
    );
  }
  return null;
}

const SubscriptionsPage = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'merchant' | 'amount' | 'nextBillingDate' | 'status'>('amount');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const { data: subscriptions = [], isLoading, refetch } = useSubscriptions();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // Always fetch fresh data every time this page is visited
  useEffect(() => {
    refetch();
  }, []);

  const handleSort = (column: 'merchant' | 'amount' | 'nextBillingDate' | 'status') => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('desc'); // Default to desc when switching to a new column
    }
  };

  const filteredSubscriptions = subscriptions
    .filter((sub) => {
      const matchesSearch = sub.merchant.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = filterStatus === 'all' || sub.status === filterStatus;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      const modifier = sortOrder === 'asc' ? 1 : -1;
      
      switch (sortBy) {
        case 'amount':
          return (a.amount - b.amount) * modifier;
        case 'nextBillingDate':
          return (new Date(a.nextBillingDate).getTime() - new Date(b.nextBillingDate).getTime()) * modifier;
        case 'merchant':
          return a.merchant.localeCompare(b.merchant) * modifier;
        case 'status':
          return a.status.localeCompare(b.status) * modifier;
        default:
          return 0;
      }
    });

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/subscriptions/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) throw new Error();
      toast.success('Subscription deleted');
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
    } catch (error) {
      toast.error('Failed to delete subscription');
    }
  };

  const handleDeleteAll = async () => {
    try {
      const res = await fetch('/api/subscriptions', {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      toast.success(`Deleted ${data.count} subscription(s)`);
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
    } catch (error) {
      toast.error('Failed to delete all subscriptions');
    }
  };

  const handleToggleStatus = async (sub: Subscription) => {
    try {
      const newStatus = sub.status === 'active' ? 'paused' : 'active';
      const res = await fetch(`/api/subscriptions/${sub.id}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error();
      toast.success(`Subscription ${newStatus}`);
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <main className="p-4 md:p-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-6 sm:mb-8"
        >
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mb-1 sm:mb-2">Subscriptions</h1>
            <p className="text-xs sm:text-sm text-muted-foreground">Manage all your active and paused subscriptions.</p>
          </div>
          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            {subscriptions.length > 0 && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" className="flex-1 sm:flex-initial gap-2 border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive h-10">
                    <Trash2 className="w-4 h-4" />
                    Delete All
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete all subscriptions?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently delete all <strong>{subscriptions.length}</strong> subscription(s) from your account. This cannot be undone — you'll need to reconnect your bank or re-add them manually.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDeleteAll}
                      className="bg-destructive hover:bg-destructive/90"
                    >
                      Delete All
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            <AddSubscriptionForm>
              <Button className="flex-1 sm:flex-initial h-10">
                <Plus className="w-4 h-4 mr-2" />
                Add Subscription
              </Button>
            </AddSubscriptionForm>
          </div>
        </motion.div>

        {isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="md:glass-card md:p-6"
          >
            {/* Search and Filters */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 mb-4 sm:mb-6">
              <div className="relative flex-1 w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search subscriptions..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-10 bg-secondary/50 border-white/10"
                />
              </div>
              <div className="hidden sm:block sm:w-[180px]">
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="bg-secondary/50 border-white/10">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="suggested">Needs Review</SelectItem>
                    <SelectItem value="paused">Paused</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Mobile Filter Chips & Sort Control (Copilot / Linear mobile pattern) */}
            <div className="flex md:hidden items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                {[
                  { key: 'all', label: 'All' },
                  { key: 'active', label: 'Active' },
                  { key: 'suggested', label: 'Review' },
                  { key: 'paused', label: 'Paused' },
                ].map((chip) => {
                  const active = filterStatus === chip.key;
                  return (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={() => setFilterStatus(chip.key)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all border ${
                        active
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-white/[0.04] border-white/10 text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>

              <Select
                value={`${sortBy}:${sortOrder}`}
                onValueChange={(val) => {
                  const [col, ord] = val.split(':') as [typeof sortBy, typeof sortOrder];
                  setSortBy(col);
                  setSortOrder(ord);
                }}
              >
                <SelectTrigger className="w-[138px] h-8 text-xs bg-white/[0.04] border-white/10 rounded-full px-3 shrink-0">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent align="end">
                  <SelectItem value="amount:desc">Highest Price</SelectItem>
                  <SelectItem value="amount:asc">Lowest Price</SelectItem>
                  <SelectItem value="nextBillingDate:asc">Next Billing</SelectItem>
                  <SelectItem value="merchant:asc">Name (A–Z)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Mobile Cards View */}
            <div className="grid grid-cols-1 gap-3 md:hidden mb-6">
              {filteredSubscriptions.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-8 text-center glass-card border-dashed">
                  <div className="w-12 h-12 rounded-full bg-secondary/50 flex items-center justify-center mb-4">
                    <Search className="w-6 h-6 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-medium mb-1">No subscriptions found</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    We couldn't find any subscriptions matching your criteria.
                  </p>
                  <Button variant="outline" onClick={() => { setSearchQuery(''); setFilterStatus('all'); }}>
                    Clear Filters
                  </Button>
                </div>
              ) : (
                filteredSubscriptions.map((sub) => (
                  <div
                    key={sub.id}
                    onClick={() => navigate(`/dashboard/subscriptions/${sub.id}`)}
                    className="glass-card p-3.5 flex flex-col gap-3 relative overflow-hidden cursor-pointer active:scale-[0.99] transition-transform"
                  >
                    {sub.status === 'active' && (
                      <div className="absolute left-0 top-3.5 bottom-3.5 w-0.5 rounded-full bg-success" />
                    )}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <BrandLogo logo={sub.logo} color={sub.color} size="md" />
                        <div className="min-w-0">
                          <h3 className="font-semibold text-sm sm:text-base truncate">{sub.merchant}</h3>
                          <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                            <p className="text-xs text-muted-foreground truncate">{sub.category}</p>
                            <SourceBadge source={sub.detectionSource} />
                          </div>
                        </div>
                      </div>
                      <div onClick={(e) => e.stopPropagation()} className="shrink-0">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0 -mr-1">
                              <span className="sr-only">Open menu</span>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="rounded-xl border-white/10 bg-[#0b111e]/95 backdrop-blur-xl">
                            <DropdownMenuItem onClick={() => handleToggleStatus(sub)}>
                              {sub.status === 'active' ? (
                                <><PauseCircle className="mr-2 h-4 w-4" /><span>Pause</span></>
                              ) : (
                                <><PlayCircle className="mr-2 h-4 w-4" /><span>{sub.status === 'suggested' ? 'Confirm' : 'Resume'}</span></>
                              )}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => handleDelete(sub.id)}
                              className="text-destructive focus:text-destructive"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              <span>Delete</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-white/[0.06]">
                      <div>
                        <p className="text-[10px] text-muted-foreground mb-0.5 uppercase tracking-wider font-medium">
                          Price / {sub.frequency}
                        </p>
                        <p className="font-mono tabular-nums font-semibold text-sm">${sub.amount.toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted-foreground mb-0.5 uppercase tracking-wider font-medium">
                          Status & Next Bill
                        </p>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="outline"
                            className={
                              sub.status === 'active'
                                ? 'bg-green-500/10 text-green-500 border-green-500/20 px-1.5 py-0 text-[10px]'
                                : 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20 px-1.5 py-0 text-[10px]'
                            }
                          >
                            {sub.status}
                          </Badge>
                          <span className="text-xs font-medium text-foreground">
                            {new Date(sub.nextBillingDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop Data Table */}
            <div className="hidden md:block rounded-md border border-border/50 overflow-hidden">
              <Table className="min-w-[700px]">
                <TableHeader className="bg-secondary/20">
                  <TableRow>
                    <TableHead 
                      className="cursor-pointer hover:bg-secondary/40 transition-colors"
                      onClick={() => handleSort('merchant')}
                    >
                      <div className="flex items-center gap-1">
                        Service
                        {sortBy === 'merchant' ? (sortOrder === 'desc' ? <ArrowDown className="w-3 h-3"/> : <ArrowUp className="w-3 h-3"/>) : <ArrowUpDown className="w-3 h-3 opacity-30"/>}
                      </div>
                    </TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead 
                      className="cursor-pointer hover:bg-secondary/40 transition-colors"
                      onClick={() => handleSort('status')}
                    >
                      <div className="flex items-center gap-1">
                        Status
                        {sortBy === 'status' ? (sortOrder === 'desc' ? <ArrowDown className="w-3 h-3"/> : <ArrowUp className="w-3 h-3"/>) : <ArrowUpDown className="w-3 h-3 opacity-30"/>}
                      </div>
                    </TableHead>
                    <TableHead>Billing Cycle</TableHead>
                    <TableHead 
                      className="text-right cursor-pointer hover:bg-secondary/40 transition-colors"
                      onClick={() => handleSort('amount')}
                    >
                      <div className="flex items-center justify-end gap-1">
                        Price
                        {sortBy === 'amount' ? (sortOrder === 'desc' ? <ArrowDown className="w-3 h-3"/> : <ArrowUp className="w-3 h-3"/>) : <ArrowUpDown className="w-3 h-3 opacity-30"/>}
                      </div>
                    </TableHead>
                    <TableHead 
                      className="text-right cursor-pointer hover:bg-secondary/40 transition-colors"
                      onClick={() => handleSort('nextBillingDate')}
                    >
                      <div className="flex items-center justify-end gap-1">
                        Next Billing
                        {sortBy === 'nextBillingDate' ? (sortOrder === 'desc' ? <ArrowDown className="w-3 h-3"/> : <ArrowUp className="w-3 h-3"/>) : <ArrowUpDown className="w-3 h-3 opacity-30"/>}
                      </div>
                    </TableHead>
                    <TableHead className="w-[50px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSubscriptions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="h-64 text-center">
                        <div className="flex flex-col items-center justify-center text-center">
                          <div className="w-12 h-12 rounded-full bg-secondary/50 flex items-center justify-center mb-4">
                            <Search className="w-6 h-6 text-muted-foreground" />
                          </div>
                          <h3 className="text-lg font-medium mb-1">No subscriptions found</h3>
                          <p className="text-sm text-muted-foreground mb-4">
                            We couldn't find any subscriptions matching your criteria.
                          </p>
                          <Button variant="outline" onClick={() => { setSearchQuery(''); setFilterStatus('all'); }}>
                            Clear Filters
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredSubscriptions.map((sub) => (
                      <TableRow
                        key={sub.id}
                        onClick={() => navigate(`/dashboard/subscriptions/${sub.id}`)}
                        className="cursor-pointer hover:bg-secondary/30 transition-colors"
                      >
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-3">
                            <BrandLogo logo={sub.logo} color={sub.color} size="sm" />
                            <div>
                              <div>{sub.merchant}</div>
                              <SourceBadge source={sub.detectionSource} />
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{sub.category}</TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={
                              sub.status === 'active'
                                ? 'bg-green-500/10 text-green-500 border-green-500/20'
                                : 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20'
                            }
                          >
                            {sub.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="capitalize">{sub.frequency}</TableCell>
                        <TableCell className="text-right font-medium">
                          ${sub.amount.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground">
                          {new Date(sub.nextBillingDate).toLocaleDateString()}
                        </TableCell>
                        <TableCell onClick={(e) => e.stopPropagation()}>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="h-8 w-8 p-0">
                                <span className="sr-only">Open menu</span>
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                  <DropdownMenuItem onClick={() => handleToggleStatus(sub)}>
                                {sub.status === 'active' ? (
                                  <>
                                    <PauseCircle className="mr-2 h-4 w-4" />
                                    <span>Pause</span>
                                  </>
                                ) : (
                                  <>
                                    <PlayCircle className="mr-2 h-4 w-4" />
                                    <span>{sub.status === 'suggested' ? 'Confirm' : 'Resume'}</span>
                                  </>
                                )}
                              </DropdownMenuItem>
                              <DropdownMenuItem disabled>
                                <Edit className="mr-2 h-4 w-4" />
                                <span>Edit (Coming Soon)</span>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => handleDelete(sub.id)}
                                className="text-destructive focus:text-destructive"
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                <span>Delete</span>
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
};

export default SubscriptionsPage;
