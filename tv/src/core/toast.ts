// core/widgets/app_toast.dart
import { ref } from 'vue';
export const toast = ref<{ text: string; id: number } | null>(null);
let timer: ReturnType<typeof setTimeout> | undefined;
export function showToast(text: string) {
  toast.value = { text, id: Date.now() };
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { toast.value = null; }, 2500);
}
