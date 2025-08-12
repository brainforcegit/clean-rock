import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type SourceFilterType = "all" | "source" | "generated";

interface SourceFilterProps {
  value: SourceFilterType;
  onChange: (value: SourceFilterType) => void;
}

export function SourceFilter({ value, onChange }: SourceFilterProps) {
  return (
    <Tabs value={value} onValueChange={(v) => onChange(v as SourceFilterType)}>
      <TabsList className="grid w-full grid-cols-3">
        <TabsTrigger value="all">All</TabsTrigger>
        <TabsTrigger value="source">Sources</TabsTrigger>
        <TabsTrigger value="generated">Generated</TabsTrigger>
      </TabsList>
    </Tabs>
  );
}