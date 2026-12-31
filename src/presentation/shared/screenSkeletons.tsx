/*
 * Shapes of each screen while it has no data, built with the same containers and sizes as the real
 * layout so nothing jumps when the data arrives.
 */
import { Bone, times } from './Skeleton.tsx';

const GRID = 'cards';

/** A thumbnail with two lines of text. */
function RowBones({ thumb = 44 }: { thumb?: number }) {
  return (
    <div className="flex items-center gap-3">
      <span className="bone shrink-0" style={{ width: thumb, height: thumb }} />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <Bone className="h-4 w-3/4" />
        <Bone className="h-3 w-1/3" />
      </div>
    </div>
  );
}

export function LineBones({ lines = 3 }: { lines?: number }) {
  return (
    <div className="panel flex flex-col gap-3">
      <Bone className="h-6 w-1/2" />
      {times(lines, (index) => <Bone key={index} className={`h-4 ${index % 2 ? 'w-2/3' : 'w-full'}`} />)}
    </div>
  );
}

export function OrderCardBones({ items = 2 }: { items?: number }) {
  return (
    <div className="panel flex flex-col gap-3 border-t-4 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex w-2/3 flex-col gap-2">
          <Bone className="h-9 w-20" />
          <Bone className="h-6 w-full" />
        </div>
        <Bone className="h-7 w-24" />
      </div>
      <Bone className="h-5 w-28" />
      <div className="sunken flex flex-col gap-2 p-2">{times(items, (index) => <RowBones key={index} thumb={40} />)}</div>
      <div className="flex items-center justify-between">
        <Bone className="h-8 w-28" />
        <Bone className="h-7 w-28" />
      </div>
      <Bone className="h-14 w-full" />
    </div>
  );
}

export function OrderGridBones() {
  return <div className={GRID}>{times(3, (index) => <OrderCardBones key={index} />)}</div>;
}

export function BoardBones() {
  return (
    <>
      <div className="segmented mb-4 flex-nowrap! lg:hidden">{times(3, (index) => <Bone key={index} className="h-16 flex-1" />)}</div>
      <div className="lg:grid lg:min-h-[calc(100dvh-11rem)] lg:grid-cols-3 lg:gap-4">
        {times(3, (column) => (
          <div key={column} className={`${column ? 'hidden' : 'cards'} min-w-0 lg:flex lg:flex-col lg:gap-4 lg:rounded-3xl lg:bg-sunken/70 lg:p-3`}>
            <Bone className="hidden h-9 w-full lg:block" />
            <OrderCardBones />
            {column === 0 && <OrderCardBones items={1} />}
          </div>
        ))}
      </div>
    </>
  );
}

export function DetailBones() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        <Bone className="h-7 w-24" />
        <Bone className="h-7 w-24" />
        <Bone className="h-7 flex-1" />
      </div>
      <div className="panel grid grid-cols-4 px-2 py-3">
        {times(4, (index) => (
          <div key={index} className="flex flex-col items-center gap-1.5">
            <Bone className="size-10 rounded-full!" />
            <Bone className="h-5 w-16" />
          </div>
        ))}
      </div>
      <div className="grid items-start gap-4 @3xl:grid-cols-2 @6xl:grid-cols-3">
        <div className="panel flex flex-col gap-3">
          <Bone className="h-7 w-2/3" />
          {times(3, (index) => <Bone key={index} className="h-14 w-full" />)}
        </div>
        <div className="panel flex flex-col gap-3">
          <Bone className="h-6 w-32" />
          {times(2, (index) => <RowBones key={index} />)}
          <Bone className="h-24 w-full" />
        </div>
        <div className="panel flex flex-col gap-3 @3xl:col-span-2 @6xl:col-span-1">
          <Bone className="h-24 w-full" />
          <Bone className="h-11 w-full" />
        </div>
      </div>
    </div>
  );
}

export function DeliveryBones({ count = 1 }: { count?: number }) {
  return (
    <div className={count > 1 ? GRID : 'flex flex-col gap-3'}>
      {times(count, (index) => (
        <div key={index} className="panel flex flex-col gap-3">
          <Bone className="h-11 w-2/3" />
          <div className="sunken p-3"><RowBones thumb={52} /></div>
          <Bone className="h-7 w-28" />
          <Bone className="h-14 w-full" />
          <Bone className="h-11 w-full" />
        </div>
      ))}
    </div>
  );
}

export function ManualBones() {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start 2xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
      <div className="panel flex flex-col gap-3">
        <Bone className="h-8 w-40" />
        <div className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-3">
          {times(8, (index) => (
            <div key={index} className="sunken flex flex-col items-center gap-2 p-2">
              <Bone className="size-18" />
              <Bone className="h-5 w-3/4" />
              <Bone className="h-4 w-1/2" />
              <Bone className="h-12 w-32" />
            </div>
          ))}
        </div>
      </div>
      <div className="panel flex h-fit flex-col gap-4">
        <Bone className="h-8 w-48" />
        <Bone className="h-14 w-full" />
        {times(4, (index) => (
          <div key={index} className="flex flex-col gap-1">
            <Bone className="h-5 w-24" />
            <Bone className="h-11 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

function CardGridBones({ count, lines = 0, className = GRID }: { count: number; lines?: number; className?: string }) {
  return (
    <div className={className}>
      {times(count, (index) => (
        <div key={index} className="panel flex flex-col gap-3">
          <RowBones thumb={64} />
          {times(lines, (line) => <Bone key={line} className="h-11 w-full" />)}
        </div>
      ))}
    </div>
  );
}

export function ProductsBones() {
  return (
    <>
      <Bone className="mb-3 h-7 w-28" />
      <CardGridBones count={6} lines={3} />
    </>
  );
}

export function StockGridBones() {
  return (
    <>
      <Bone className="mb-3 h-7 w-20" />
      <div className="cards [--card-min:15rem]">
        {times(6, (index) => (
          <div key={index} className="panel flex flex-col gap-3">
            <RowBones thumb={64} />
            <Bone className="h-32 w-full" />
            <Bone className="h-17 w-full" />
            <Bone className="h-14 w-full" />
          </div>
        ))}
      </div>
    </>
  );
}

export function RowListBones({ count = 4, className = 'flex flex-col gap-2' }: { count?: number; className?: string }) {
  return <div className={className}>{times(count, (index) => <div key={index} className="panel p-3"><RowBones /></div>)}</div>;
}

export function ProductionBones() {
  return (
    <div className="panel flex flex-col gap-3 p-2 sm:p-4">
      <Bone className="h-6 w-full" />
      {times(5, (index) => <RowBones key={index} thumb={48} />)}
    </div>
  );
}

export function CustomersBones() {
  return (
    <>
      <Bone className="mb-3 h-6 w-28" />
      <RowListBones count={6} className="cards gap-3!" />
    </>
  );
}

export function CustomerHistoryBones() {
  return (
    <div className="flex flex-col gap-3">
      <div className="panel cards gap-3! [--card-min:12rem]">{times(3, (index) => <Bone key={index} className="h-18 w-full" />)}</div>
      {times(2, (index) => <LineBones key={index} lines={2} />)}
    </div>
  );
}

export function CustomerBones() {
  return (
    <>
      <Bone className="mb-3 h-9 w-64" />
      <div className="mb-5 flex flex-wrap gap-3">{times(3, (index) => <Bone key={index} className="h-11 w-44" />)}</div>
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <LineBones lines={6} />
        <CustomerHistoryBones />
      </div>
    </>
  );
}

export function TileBones() {
  return (
    <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Bone className="col-span-2 h-30 lg:row-span-2 lg:h-full" />
      {times(4, (index) => <Bone key={index} className="h-21 w-full" />)}
    </div>
  );
}

export function SalesBones() {
  return (
    <>
      <TileBones />
      <div className="panel mb-5 flex flex-col gap-4">
        <Bone className="h-7 w-40" />
        <Bone className="h-6 w-64" />
        <div className="flex h-48 items-end gap-2">
          {times(12, (index) => (
            <span key={index} className="bone flex-1" style={{ height: `${35 + ((index * 37) % 60)}%` }} />
          ))}
        </div>
        <Bone className="h-11 w-32" />
      </div>
    </>
  );
}

export function RankBones() {
  return (
    <div className="panel flex flex-col gap-3">
      <Bone className="h-7 w-48" />
      {times(3, (index) => <RowBones key={index} thumb={36} />)}
    </div>
  );
}

export function SettingsStoreBones() {
  return (
    <>
      <Bone className="mb-3 h-7 w-36" />
      <div className="cards mb-8">
        <Bone className="h-52 w-full" />
        <LineBones lines={5} />
      </div>
    </>
  );
}

export function CostsBones() {
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="flex flex-col gap-3">
        <Bone className="h-17 w-full" />
        <div className="grid grid-cols-2 gap-3">{times(2, (index) => <Bone key={index} className="h-64 w-full" />)}</div>
      </div>
      <LineBones lines={6} />
    </div>
  );
}

export function CandidateBones() {
  return <CardGridBones count={4} lines={2} className="cards [--card-min:16rem]" />;
}
