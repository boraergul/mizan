import { balance, moduleDefs, type Layer, type LayerType, type ModuleId, type OwnedModule } from './content';

/** Modülün ve katmanın gücü aynı eğriyi izler. */
export function powerAt(level: number): number {
  return balance.modulePowerBase * balance.modulePowerGrowth ** (level - 1);
}

export function layerPassedBy(id: ModuleId): LayerType | null {
  return moduleDefs.find((m) => m.id === id)?.passes ?? null;
}

export function moduleFor(type: LayerType): ModuleId {
  const def = moduleDefs.find((m) => m.passes === type);
  if (!def) throw new Error(`Bu katmanı geçen modül yok: ${type}`);
  return def.id;
}

export function passDuration(layer: Layer, module: OwnedModule): number {
  return (powerAt(layer.level) / powerAt(module.level)) * balance.passSeconds;
}

/** Gürültü modül başına hesaplanır; ileride modüle özel çarpanlar eklenebilir. */
export function moduleNoise(_module: OwnedModule, tool: readonly OwnedModule[]): number {
  return tool.some((m) => m.id === 'susturucu') ? balance.silencerNoise : 1;
}

export function missingModules(layers: readonly Layer[], tool: readonly OwnedModule[]): ModuleId[] {
  const needed = new Set(layers.map((l) => moduleFor(l.type)));
  return [...needed].filter((id) => !tool.some((m) => m.id === id));
}
