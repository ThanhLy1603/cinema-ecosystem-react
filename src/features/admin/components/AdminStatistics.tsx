import { useQuery } from '@tanstack/react-query';
import { CalendarClock, ChartColumnBig, CirclePercent, Ticket, Wallet, type LucideIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { getStatisticsReport } from '@/api/staff/operationsApi';
import Alert from '@/components/ui/Alert';
import LinkButton from '@/components/ui/LinkButton';
import SelectField, { type SelectOption } from '@/components/ui/SelectField';
import TextField from '@/components/ui/TextField';
import { useCinemaOptions } from '@/lib/cinema/useCinemaOptions';
import { getErrorMessage } from '@/lib/common/apiError';
import { formatVnd } from '@/lib/common/currencyFormat';
import { cn } from '@/lib/common/utils';
import { addDaysToDate, formatDisplayDate, isValidDate, todayInVietnam } from '@/lib/common/vietnamTime';
import type { CinemaStatistics, MovieStatistics, StatisticsReport } from '@/types/staff/operations';
import StatisticsTrend from './StatisticsTrend';

type Period = 'today' | 'week' | 'month' | 'custom';
type MovieSort = 'tickets' | 'occupancy';

interface DateRange {
   from: string;
   to: string;
}

const PERIODS: { id: Period; label: string }[] = [
   { id: 'today', label: 'Hôm nay' },
   { id: 'week', label: '7 ngày qua' },
   { id: 'month', label: 'Tháng này' },
   { id: 'custom', label: 'Tùy chọn' },
];
const numberFormat = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
const TABLE_CLASS = 'w-full min-w-max text-left text-sm tabular-nums [&_th]:px-4 [&_th]:py-2.5 [&_td]:px-4 [&_td]:py-2.5';

function occupancy(occupied: number, capacity: number): number | null {
   return capacity === 0 ? null : 100 * occupied / capacity;
}

function formatOccupancy(value: number | null): string {
   return value === null ? '—' : `${numberFormat.format(value)}%`;
}

function formatChange(
   current: number | null,
   previous: number | null,
   kind: 'percent' | 'currency' | 'points',
): string {
   if (current === null || previous === null) {
      return 'Chưa có số liệu để so sánh';
   }
   const difference: number = current - previous;
   if (difference === 0) {
      return 'Bằng kỳ trước';
   }
   const sign: string = difference > 0 ? '+' : '−';
   if (kind === 'points') {
      return `${sign}${numberFormat.format(Math.abs(difference))} điểm % so với kỳ trước`;
   }
   if (kind === 'currency' && previous <= 0) {
      return `${sign}${formatVnd(Math.abs(difference))} so với kỳ trước`;
   }
   if (previous === 0) {
      return `+${numberFormat.format(current)} so với kỳ trước`;
   }
   return `${sign}${numberFormat.format(100 * Math.abs(difference) / previous)}% so với kỳ trước`;
}

function StatisticsCards({ report }: { report: StatisticsReport }): ReactElement {
   const { current, previous } = report;
   const capacityRate: number | null = occupancy(current.occupiedSeats, current.sellableSeats);
   const metrics: { label: string; value: string; description: string; change: string; icon: LucideIcon }[] = [
      {
         label: 'Tiền thu sau hoàn',
         value: formatVnd(current.netAmount),
         description: `Đã thu ${formatVnd(current.receivedAmount)} · Đã hoàn ${formatVnd(current.refundedAmount)}`,
         change: formatChange(current.netAmount, previous.netAmount, 'currency'),
         icon: Wallet,
      },
      {
         label: 'Vé bán',
         value: numberFormat.format(current.ticketsSold),
         description: 'Vé còn hiệu lực theo ngày thanh toán',
         change: formatChange(current.ticketsSold, previous.ticketsSold, 'percent'),
         icon: Ticket,
      },
      {
         label: 'Suất đã chiếu',
         value: numberFormat.format(current.completedShowtimes),
         description: 'Suất đã kết thúc, tính theo ngày bắt đầu',
         change: formatChange(current.completedShowtimes, previous.completedShowtimes, 'percent'),
         icon: CalendarClock,
      },
      {
         label: 'Tỷ lệ lấp đầy',
         value: formatOccupancy(capacityRate),
         description: capacityRate === null
            ? 'Chưa có ghế để tính tỷ lệ'
            : `${numberFormat.format(current.occupiedSeats)} / ${numberFormat.format(current.sellableSeats)} ghế`,
         change: formatChange(capacityRate, occupancy(previous.occupiedSeats, previous.sellableSeats), 'points'),
         icon: CirclePercent,
      },
   ];

   return (
      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
         {metrics.map(({ label, value, description, change, icon: Icon }) => (
            <div key={label} className="min-w-0 rounded-xl bg-white p-4 ring-1 ring-ink-100">
               <dt className="flex items-center justify-between gap-2 text-sm font-semibold text-ink-600">
                  {label}
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700">
                     <Icon className="size-4" aria-hidden="true" />
                  </span>
               </dt>
               <dd className="mt-1 break-words text-2xl font-bold tabular-nums text-ink-900">{value}</dd>
               <dd className={cn(
                  'mt-2 text-xs font-semibold',
                  change.startsWith('+') ? 'text-emerald-700' : change.startsWith('−') ? 'text-rose-700' : 'text-ink-500',
               )}>{change}</dd>
               <dd className="mt-2 text-xs leading-relaxed text-ink-500">{description}</dd>
            </div>
         ))}
      </dl>
   );
}

function CinemaTable({ cinemas, onSelect }: {
   cinemas: CinemaStatistics[];
   onSelect: (cinemaId: string) => void;
}): ReactElement {
   return (
      <section className="min-w-0 rounded-xl bg-white ring-1 ring-ink-100" aria-labelledby="statistics-cinemas">
         <h3 id="statistics-cinemas" className="px-4 py-4 text-base font-bold text-ink-900">So sánh chi nhánh</h3>
         {cinemas.length === 0 ? (
            <p className="px-4 pb-4 text-sm text-ink-500">Chưa có dữ liệu chi nhánh trong kỳ.</p>
         ) : (
            <div className="overflow-x-auto">
               <table aria-labelledby="statistics-cinemas" className={TABLE_CLASS}>
                  <thead className="bg-ink-50 text-xs text-ink-600">
                     <tr>
                        <th scope="col">Chi nhánh</th>
                        <th scope="col" className="text-right">Tiền thu sau hoàn</th>
                        <th scope="col" className="text-right">Vé bán</th>
                        <th scope="col" className="text-right">Suất đã chiếu</th>
                        <th scope="col" className="text-right">Lấp đầy</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-ink-100">
                     {cinemas.map(({ cinemaId, cinemaName, totals }) => (
                        <tr key={cinemaId}>
                           <th scope="row" className="whitespace-normal font-semibold">
                              <button type="button" onClick={() => onSelect(String(cinemaId))}
                                 className="text-left text-brand-700 hover:underline">
                                 {cinemaName}
                              </button>
                           </th>
                           <td className="text-right font-semibold">{formatVnd(totals.netAmount)}</td>
                           <td className="text-right">{numberFormat.format(totals.ticketsSold)}</td>
                           <td className="text-right">{numberFormat.format(totals.completedShowtimes)}</td>
                           <td className="text-right">{formatOccupancy(occupancy(totals.occupiedSeats, totals.sellableSeats))}</td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>
         )}
      </section>
   );
}

function MovieTable({ movies }: { movies: MovieStatistics[] }): ReactElement {
   const [sort, setSort] = useState<MovieSort>('tickets');
   const rankedMovies: MovieStatistics[] = sort === 'tickets' ? movies : [...movies].sort(
      (a, b) => (occupancy(b.occupiedSeats, b.sellableSeats) ?? -1)
         - (occupancy(a.occupiedSeats, a.sellableSeats) ?? -1) || b.occupiedSeats - a.occupiedSeats,
   );

   return (
      <section className="min-w-0 rounded-xl bg-white ring-1 ring-ink-100" aria-labelledby="statistics-movies">
         <div className="flex flex-wrap items-center justify-between gap-2 p-4">
            <h3 id="statistics-movies" className="text-base font-bold text-ink-900">Hiệu quả theo phim</h3>
            {movies.length > 0 && (
               <div className="w-40">
                  <SelectField id="statistics-movie-sort" label="Sắp xếp phim" hideLabel value={sort}
                     options={[{ value: 'tickets', label: 'Theo vé bán' }, { value: 'occupancy', label: 'Theo tỷ lệ lấp đầy' }]}
                     onChange={(value) => setSort(value === 'occupancy' ? 'occupancy' : 'tickets')} />
               </div>
            )}
         </div>
         {movies.length === 0 ? (
            <p className="px-4 pb-4 text-sm text-ink-500">Chưa có suất chiếu kết thúc trong kỳ.</p>
         ) : (
            <div className="overflow-x-auto">
               <table aria-labelledby="statistics-movies" className={TABLE_CLASS}>
                  <thead className="bg-ink-50 text-xs text-ink-600">
                     <tr>
                        <th scope="col">Phim</th>
                        <th scope="col" className="text-right">Suất đã chiếu</th>
                        <th scope="col" className="text-right">Vé theo suất</th>
                        <th scope="col" className="text-right">Lấp đầy</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-ink-100">
                     {rankedMovies.slice(0, 10).map((movie) => (
                        <tr key={movie.movieId}>
                           <th scope="row" className="whitespace-normal font-semibold text-ink-900">{movie.movieTitle}</th>
                           <td className="text-right">{numberFormat.format(movie.completedShowtimes)}</td>
                           <td className="text-right">{numberFormat.format(movie.occupiedSeats)}</td>
                           <td className="text-right">{formatOccupancy(occupancy(movie.occupiedSeats, movie.sellableSeats))}</td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>
         )}
         {rankedMovies.length > 10 && <p className="p-4 text-xs text-ink-500">Hiển thị 10 phim đầu trong {rankedMovies.length} phim.</p>}
      </section>
   );
}

export default function AdminStatistics({ isAdmin }: { isAdmin: boolean }): ReactElement {
   const [period, setPeriod] = useState<Period>('week');
   const [cinemaId, setCinemaId] = useState<string>('');
   const [customRange, setCustomRange] = useState<DateRange>(() => {
      const today: string = todayInVietnam();
      return { from: addDaysToDate(today, -6), to: today };
   });
   const today: string = todayInVietnam();
   const ranges: Record<Period, DateRange> = {
      today: { from: today, to: today },
      week: { from: addDaysToDate(today, -6), to: today },
      month: { from: `${today.slice(0, 7)}-01`, to: today },
      custom: customRange,
   };
   const { from, to } = ranges[period];
   const validRange: boolean = isValidDate(from) && isValidDate(to) && from <= to && to <= today;
   const cinemaOptionsQuery = useCinemaOptions();
   const statisticsQuery = useQuery({
      queryKey: ['operations', 'statistics', cinemaId, from, to],
      queryFn: () => getStatisticsReport(cinemaId ? Number(cinemaId) : undefined, from, to),
      enabled: validRange,
   });
   const report: StatisticsReport | undefined = statisticsQuery.data;
   const cinemaOptions: Map<string, string> = new Map(
      (cinemaOptionsQuery.data ?? []).map((cinema) => [String(cinema.id), cinema.name]),
   );
   for (const cinema of report?.cinemas ?? []) {
      cinemaOptions.set(String(cinema.cinemaId), cinema.cinemaName);
   }
   const options: SelectOption[] = [
      { value: '', label: isAdmin ? 'Toàn hệ thống' : 'Tất cả chi nhánh phụ trách' },
      ...Array.from(cinemaOptions, ([value, label]) => ({ value, label })),
   ];
   const reportParams = new URLSearchParams({ from, to, ...(cinemaId && { cinemaId }) });

   return (
      <section className="space-y-4" aria-labelledby="admin-statistics">
         <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
               <h2 id="admin-statistics" className="text-xl font-bold text-ink-900">Thống kê kinh doanh</h2>
               {validRange && (
                  <p className="mt-1 text-sm text-ink-500">
                     {from === to ? formatDisplayDate(from) : `${formatDisplayDate(from)} – ${formatDisplayDate(to)}`}
                     {report && ` · Kỳ trước ${formatDisplayDate(report.previousFrom)} – ${formatDisplayDate(report.previousTo)}`}
                  </p>
               )}
            </div>
            <LinkButton to={validRange ? `/admin/operations/revenue?${reportParams}` : '/admin/operations/revenue'}
               variant="light" icon={<ChartColumnBig className="size-4" aria-hidden="true" />}>
               Báo cáo doanh thu
            </LinkButton>
         </div>
         <div className="flex flex-wrap items-end gap-3 rounded-xl bg-white p-4 ring-1 ring-ink-100">
            <div role="group" aria-label="Khoảng thống kê" className="flex flex-wrap gap-1 rounded-lg bg-ink-100 p-1">
               {PERIODS.map(({ id, label }) => (
                  <button key={id} type="button" aria-pressed={period === id} onClick={() => setPeriod(id)}
                     className={cn('rounded-md px-2.5 py-2 text-sm font-semibold sm:px-3',
                        period === id ? 'bg-white text-brand-700 shadow-sm' : 'text-ink-600 hover:text-ink-900')}>
                     {label}
                  </button>
               ))}
            </div>
            <div className="w-full sm:w-56">
               <SelectField id="statistics-cinema" label="Chi nhánh" value={cinemaId} options={options}
                  onChange={setCinemaId} placeholder={cinemaId ? `Chi nhánh #${cinemaId}` : undefined} />
            </div>
            {period === 'custom' && (
               <>
                  <TextField id="statistics-from" label="Từ ngày" type="date" value={from} max={to || today}
                     onChange={(value) => setCustomRange({ ...customRange, from: value })} />
                  <TextField id="statistics-to" label="Đến ngày" type="date" value={to} max={today}
                     onChange={(value) => setCustomRange({ ...customRange, to: value })} />
               </>
            )}
         </div>
         {!validRange && <Alert variant="error">Chọn khoảng ngày hợp lệ, với ngày kết thúc không sau hôm nay.</Alert>}
         {cinemaOptionsQuery.isError && cinemaOptions.size === 0 && (
            <Alert variant="error">Không tải được danh sách chi nhánh.</Alert>
         )}
         {statisticsQuery.isError && <Alert variant="error">{getErrorMessage(statisticsQuery.error)}</Alert>}
         {validRange && statisticsQuery.isPending && <p role="status" className="text-sm text-ink-500">Đang tải thống kê…</p>}
         {validRange && report && (
            <>
               <StatisticsCards report={report} />
               <StatisticsTrend key={`${from}/${to}`} from={from} to={to} daily={report.daily} />
               <div className="grid gap-4 2xl:grid-cols-2">
                  <CinemaTable cinemas={report.cinemas} onSelect={setCinemaId} />
                  <MovieTable movies={report.movies} />
               </div>
               <p className="text-xs leading-relaxed text-ink-500">
                  Số liệu theo giờ Việt Nam. Vé bán được ghi nhận theo ngày thanh toán.
                  Tỷ lệ lấp đầy tính trên các suất đã kết thúc, dựa vào số ghế đang hoạt động trong sơ đồ phòng và ghế đã bán còn hiệu lực.
               </p>
            </>
         )}
      </section>
   );
}
