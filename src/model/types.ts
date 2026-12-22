export type Booking = {
  id: string;
  date: string;
  start: string;
  end: string;
  title?: string;
};

export type BookingInput = Omit<Booking, 'id'>;
export type Interval = { start: string; end: string; booking?: Booking };

export type BookingIssue = {
  kind: 'date' | 'title' | 'time' | 'conflict' | 'form';
  message: string;
};

export enum LoadStatus {
  Loading = 'loading',
  Error = 'error',
  Ready = 'ready',
}

export enum DialogMode {
  Create = 'create',
  Edit = 'edit',
  Delete = 'delete',
  View = 'view',
}

export type LoadState =
  | { date: string; status: LoadStatus.Loading }
  | { date: string; status: LoadStatus.Error; message: string }
  | { date: string; status: LoadStatus.Ready; bookings: Booking[] };

export type DialogState =
  | { mode: DialogMode.Create; initial: BookingInput }
  | { mode: DialogMode.Edit | DialogMode.Delete | DialogMode.View; booking: Booking };
