import { CategoryKey } from '../constants/category';

export interface ItemForm {
  type: 'event' | 'task';
  title: string;
  category: CategoryKey;
  dueDate?: string;
  dueTime?: string;
  startDate?: string;
  endDate?: string;
  startTime?: string;
  memo?: string;
  important: boolean;
  completed: boolean;
}

export interface Item extends ItemForm {
  id: string;
}
