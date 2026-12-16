import { toast } from '@/lib/toast'
import { getErrorMessage } from '@/lib/errors'

export function toastSuccess(title: string, description?: string): void {
  toast.success({ title, description })
}

/** Devuelve un handler `onError` para `useMutation` con el mensaje ya legible. */
export function toastError(title: string): (error: unknown) => void {
  return (error) => toast.error({ title, description: getErrorMessage(error) })
}
