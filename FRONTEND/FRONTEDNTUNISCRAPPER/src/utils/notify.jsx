import { toast } from 'sonner';

export const notify = {
  success : (msg) => toast.success(msg),
  error   : (msg) => toast.error(msg),
  info    : (msg) => toast.info(msg),
  warning : (msg) => toast.warning(msg),
  loading : (msg) => toast.loading(msg),
  promise : (promise, msgs) => toast.promise(promise, msgs),
};