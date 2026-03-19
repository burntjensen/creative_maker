import type {
  BrandProfile,
  CopyVariant,
  CreativeIntent,
  GenerationJob,
  SSEEvent,
  Variation,
} from '../../shared/types';

export interface GenerationState {
  job: GenerationJob;
  brand: BrandProfile;
  creativeIntent: CreativeIntent | null;
  copyVariants: CopyVariant[];
  templateCode: string | null;
  variations: Variation[];
  listeners: Set<(event: SSEEvent) => void>;
}
