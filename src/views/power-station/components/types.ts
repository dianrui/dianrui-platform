import type { TableColumnsType } from 'ant-design-vue';

export interface OptionItem {
  label: string;
  value: any;
}

export type FilterFieldType =
  | 'date'
  | 'input'
  | 'month'
  | 'monthRange'
  | 'range'
  | 'select';

export interface FilterField {
  fieldName?: string;
  key: string;
  label: string;
  options?: OptionItem[];
  placeholder?: string;
  span?: number;
  type?: FilterFieldType;
}

export interface ActionItem {
  danger?: boolean;
  key: string;
  label: string;
  type?: 'default' | 'primary';
}

export interface RowAction {
  danger?: boolean;
  key: string;
  label: string;
}

export interface PageTab {
  field?: string;
  label: string;
  value: string;
}

export interface ListPageConfig {
  columns: TableColumnsType;
  createPath?: string;
  description?: string;
  editPath?: string;
  filters?: FilterField[];
  headerActions?: ActionItem[];
  pageSize?: number;
  rowActions?: RowAction[];
  rowKey?: string;
  rows: any[];
  scrollX?: number;
  selectable?: boolean;
  tabs?: PageTab[];
  title: string;
  toolbarActions?: ActionItem[];
}

export interface MetricItem {
  color?: string;
  label: string;
  sub?: string;
  unit?: string;
  value: number | string;
}

export interface ChartItem {
  height?: number;
  option: any;
  span?: number;
  title?: string;
}

export interface StatPageConfig {
  charts?: ChartItem[];
  columns?: TableColumnsType;
  description?: string;
  filters?: FilterField[];
  headerActions?: ActionItem[];
  metrics?: MetricItem[];
  rows?: any[];
  tips?: string[];
  title: string;
}
