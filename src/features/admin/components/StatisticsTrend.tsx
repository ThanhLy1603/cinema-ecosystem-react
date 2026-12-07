import { useState, type ReactElement } from 'react';
import { formatVnd } from '@/lib/common/currencyFormat';
import { cn } from '@/lib/common/utils';
import { addDaysToDate, formatDayMonth, formatDisplayDate } from '@/lib/common/vietnamTime';
import type { DailySales } from '@/types/staff/operations';

interface StatisticsTrendProps {
   from: string;
   to: string;
   daily: DailySales[];
}

interface SalesBucket extends Omit<DailySales, 'date'> {
   from: string;
   to: string;
}

const DAY_MS: number = 86_400_000;

function buildBuckets(from: string, to: string, daily: DailySales[]): SalesBucket[] {
   const firstDay: number = Date.parse(from);
   const dayCount: number = Math.round((Date.parse(to) - firstDay) / DAY_MS) + 1;
   const step: number = dayCount <= 31 ? 1 : 7 * Math.ceil(dayCount / (7 * 30));
   const buckets: SalesBucket[] = Array.from({ length: Math.ceil(dayCount / step) }, (_, index) => ({
      from: addDaysToDate(from, index * step),
      to: addDaysToDate(from, Math.min((index + 1) * step, dayCount) - 1),
      receivedAmount: 0,
      refundedAmount: 0,
      ticketsSold: 0,
   }));

   for (const day of daily) {
      const bucket: SalesBucket = buckets[Math.floor((Date.parse(day.date) - firstDay) / DAY_MS / step)];
      bucket.receivedAmount += day.receivedAmount;
      bucket.refundedAmount += day.refundedAmount;
      bucket.ticketsSold += day.ticketsSold;
   }
   return buckets;
}

export default function StatisticsTrend({ from, to, daily }: StatisticsTrendProps): ReactElement {
   const buckets: SalesBucket[] = buildBuckets(from, to, daily);
   const [activeIndex, setActiveIndex] = useState<number>(buckets.length - 1);
   const activeBucket: SalesBucket = buckets[activeIndex];
   const bucketLabel: string = activeBucket.from === activeBucket.to
      ? formatDisplayDate(activeBucket.from)
      : `${formatDisplayDate(activeBucket.from)} – ${formatDisplayDate(activeBucket.to)}`;
   const maxMoney: number = Math.max(0, ...buckets.map((bucket) => bucket.receivedAmount - bucket.refundedAmount));
   const minMoney: number = Math.min(0, ...buckets.map((bucket) => bucket.receivedAmount - bucket.refundedAmount));
   const moneySpan: number = maxMoney - minMoney || 1;
   const moneyBaseline: number = maxMoney === 0 && minMoney === 0 ? 100 : 100 * maxMoney / moneySpan;
   const maxTickets: number = Math.max(1, ...buckets.map((bucket) => bucket.ticketsSold));
   const labelStep: number = Math.max(1, Math.ceil(buckets.length / 7));

   return (
      <section className="min-w-0 rounded-xl bg-white p-4 ring-1 ring-ink-100 sm:p-5" aria-labelledby="statistics-trend">
         <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
               <h3 id="statistics-trend" className="text-base font-bold text-ink-900">Xu hướng bán hàng</h3>
               <p className="mt-1 text-sm text-ink-500">{bucketLabel}</p>
            </div>
            <dl className="flex flex-wrap gap-x-5 gap-y-2 text-sm tabular-nums">
               <div>
                  <dt className="text-ink-500">Đã thu</dt>
                  <dd className="font-semibold text-ink-900">{formatVnd(activeBucket.receivedAmount)}</dd>
               </div>
               <div>
                  <dt className="text-ink-500">Đã hoàn</dt>
                  <dd className="font-semibold text-ink-900">{formatVnd(activeBucket.refundedAmount)}</dd>
               </div>
            </dl>
         </div>
         <div className="mt-4 space-y-1">
            <p className="text-sm font-medium text-ink-700">
               Tiền thu sau hoàn <strong className="ml-1 text-brand-700">{formatVnd(activeBucket.receivedAmount - activeBucket.refundedAmount)}</strong>
            </p>
            <p className="text-sm font-medium text-ink-700">
               Vé bán <strong className="ml-1 text-sky-700">{activeBucket.ticketsSold.toLocaleString('vi-VN')}</strong>
            </p>
         </div>
         <div className="relative mt-4 flex gap-1 rounded-lg bg-ink-50 px-1 sm:gap-1.5">
            <span className="pointer-events-none absolute inset-x-0 border-t border-ink-200"
               style={{ top: `${0.6 * moneyBaseline}%` }} aria-hidden="true" />
            {buckets.map((bucket, index) => {
               const netAmount: number = bucket.receivedAmount - bucket.refundedAmount;
               const moneyHeight: number = 100 * Math.abs(netAmount) / moneySpan;
               const barTop: number = netAmount < 0 ? moneyBaseline : moneyBaseline - moneyHeight;
               const label: string = bucket.from === bucket.to
                  ? formatDayMonth(bucket.from)
                  : `${formatDayMonth(bucket.from)} – ${formatDayMonth(bucket.to)}`;
               return (
                  <button
                     key={bucket.from}
                     type="button"
                     aria-label={`${label}, tiền thu sau hoàn ${formatVnd(netAmount)}, ${bucket.ticketsSold.toLocaleString('vi-VN')} vé`}
                     aria-pressed={activeIndex === index}
                     onFocus={() => setActiveIndex(index)}
                     onPointerEnter={() => setActiveIndex(index)}
                     onClick={() => setActiveIndex(index)}
                     className={cn(
                        'relative h-40 min-w-0 flex-1 rounded-sm focus-visible:outline-2 focus-visible:outline-brand-600',
                        activeIndex === index && 'bg-ink-100/65',
                     )}
                  >
                     <span className="absolute inset-x-0 top-0 h-3/5" aria-hidden="true">
                        <span
                           className={cn(
                              'absolute left-1/2 w-[68%] max-w-10 -translate-x-1/2 rounded-sm',
                              netAmount < 0 ? 'bg-rose-500' : 'bg-brand-600',
                           )}
                           style={{ top: `${barTop}%`, height: `${moneyHeight}%` }}
                        />
                     </span>
                     <span className="absolute inset-x-0 bottom-0 h-[31%] border-b border-ink-200" aria-hidden="true">
                        <span
                           className="absolute bottom-0 left-1/2 w-[68%] max-w-10 -translate-x-1/2 rounded-t-sm bg-sky-500"
                           style={{ height: `${100 * bucket.ticketsSold / maxTickets}%` }}
                        />
                     </span>
                  </button>
               );
            })}
         </div>
         <div className="mt-2 flex gap-1 px-1 text-center text-xs text-ink-500 sm:gap-1.5" aria-hidden="true">
            {buckets.map((bucket, index) => (
               <span key={bucket.from} className="min-w-0 flex-1">
                  {index % labelStep === 0 && (
                     <span className={buckets.length > 7 && index % (labelStep * 2) !== 0 ? 'hidden sm:inline' : ''}>
                        {formatDayMonth(bucket.from)}
                     </span>
                  )}
               </span>
            ))}
         </div>
      </section>
   );
}
