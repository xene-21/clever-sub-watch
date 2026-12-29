import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Loader2, DollarSign } from 'lucide-react';
import { getBrandInfo } from '@/lib/brands';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { api } from '@/lib/api';

const formSchema = z.object({
  merchant: z.string().min(2, 'Name must be at least 2 characters'),
  amount: z.string().refine((val) => !isNaN(Number(val)) && Number(val) > 0, {
    message: 'Amount must be a positive number',
  }),
  frequency: z.enum(['monthly', 'yearly', 'weekly']),
  category: z.string().min(2, 'Category is required'),
  status: z.enum(['active', 'paused']),
});

const FREQUENCIES: Array<{ value: 'monthly' | 'yearly' | 'weekly'; label: string }> = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
  { value: 'weekly', label: 'Weekly' },
];

const STATUSES: Array<{ value: 'active' | 'paused'; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
];

const CATEGORIES = [
  'Entertainment',
  'Productivity',
  'Developer Tools',
  'AI Tools',
  'Shopping',
  'Design',
  'Health',
  'Other',
];

export function AddSubscriptionForm({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      merchant: '',
      amount: '',
      frequency: 'monthly',
      category: 'Entertainment',
      status: 'active',
    },
  });

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      setIsLoading(true);
      const { logo, color } = getBrandInfo(values.merchant);
      await api.post('/subscriptions', {
        ...values,
        amount: Number(values.amount),
        logo,
        color,
      });

      toast.success('Subscription added successfully');
      setOpen(false);
      form.reset();
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
    } catch (error) {
      toast.error('Failed to add subscription');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const formBody = (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5 mt-4">
        <FormField
          control={form.control}
          name="merchant"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-xs uppercase tracking-wider text-muted-foreground">
                Service Name
              </FormLabel>
              <FormControl>
                <Input
                  placeholder="e.g. Netflix, Spotify, ChatGPT"
                  className="h-11 bg-white/[0.04] border-white/10 focus-visible:border-primary/50"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="amount"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-xs uppercase tracking-wider text-muted-foreground">
                Amount
              </FormLabel>
              <FormControl>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    className="h-11 pl-9 font-mono tabular-nums bg-white/[0.04] border-white/10 focus-visible:border-primary/50"
                    {...field}
                  />
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="frequency"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-xs uppercase tracking-wider text-muted-foreground">
                Billing Cycle
              </FormLabel>
              <div className="grid grid-cols-3 gap-2">
                {FREQUENCIES.map((opt) => {
                  const selected = field.value === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => field.onChange(opt.value)}
                      className={cn(
                        'h-10 rounded-xl text-xs font-medium border transition-all active:scale-[0.98]',
                        selected
                          ? 'bg-primary/15 border-primary/50 text-primary shadow-[0_0_12px_hsl(43_57%_65%/0.15)]'
                          : 'bg-white/[0.03] border-white/10 text-muted-foreground hover:text-foreground hover:bg-white/[0.06]'
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="category"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-xs uppercase tracking-wider text-muted-foreground">
                Category
              </FormLabel>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => {
                  const selected = field.value === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => field.onChange(cat)}
                      className={cn(
                        'px-3 py-1.5 rounded-full text-xs font-medium border transition-all active:scale-95',
                        selected
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-white/[0.03] border-white/10 text-muted-foreground hover:text-foreground hover:bg-white/[0.06]'
                      )}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="status"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-xs uppercase tracking-wider text-muted-foreground">
                Status
              </FormLabel>
              <div className="grid grid-cols-2 gap-2">
                {STATUSES.map((opt) => {
                  const selected = field.value === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => field.onChange(opt.value)}
                      className={cn(
                        'h-10 rounded-xl text-xs font-medium border transition-all active:scale-[0.98]',
                        selected
                          ? 'bg-white/10 border-white/25 text-foreground'
                          : 'bg-white/[0.03] border-white/10 text-muted-foreground hover:text-foreground hover:bg-white/[0.06]'
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="pt-2 pb-1">
          <Button
            type="submit"
            disabled={isLoading}
            className="w-full h-11 rounded-xl font-semibold bg-gradient-to-r from-primary to-accent text-primary-foreground shadow-lg"
          >
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Add Subscription
          </Button>
        </div>
      </form>
    </Form>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerTrigger asChild>{children}</DrawerTrigger>
        <DrawerContent>
          <div className="overflow-y-auto px-5 pb-6">
            <DrawerHeader className="px-0 pt-2 text-left">
              <DrawerTitle className="font-display text-xl">Add Subscription</DrawerTitle>
              <DrawerDescription>
                Track a recurring charge in seconds.
              </DrawerDescription>
            </DrawerHeader>
            {formBody}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{children}</SheetTrigger>
      <SheetContent className="w-full sm:max-w-md overflow-y-auto border-white/10 bg-[#0b111e]/95 backdrop-blur-2xl">
        <SheetHeader>
          <SheetTitle className="font-display text-xl">Add Subscription</SheetTitle>
          <SheetDescription>
            Enter the details of your new subscription below.
          </SheetDescription>
        </SheetHeader>
        {formBody}
      </SheetContent>
    </Sheet>
  );
}
