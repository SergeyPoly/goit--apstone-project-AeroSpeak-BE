import { ApiExtraModels, ApiProperty, ApiPropertyOptional, getSchemaPath } from '@nestjs/swagger';

/**
 * Response DTOs. They exist for the OpenAPI schema (the frontend generates its
 * types from /api-json); the data itself comes from validated JSON content.
 */

export class BriefingItemDto {
  @ApiProperty() label: string;
  @ApiProperty() value: string;
}

export class ReferenceDto {
  @ApiProperty() source: string;
  @ApiPropertyOptional() section?: string;
  @ApiPropertyOptional() url?: string;
}

export class PhraseologyNoteDto {
  @ApiProperty() id: string;
  @ApiProperty() title: string;
  @ApiProperty() shortExplanation: string;
  @ApiProperty({ type: [String] }) overview: string[];
  @ApiPropertyOptional() whyItMatters?: string;
  @ApiProperty({ type: [ReferenceDto] }) references: ReferenceDto[];
}

export class RequiredElementDto {
  @ApiProperty() id: string;
  @ApiProperty() label: string;
  @ApiProperty({ type: [String] }) acceptedVariants: string[];
  @ApiProperty() weight: number;
  @ApiPropertyOptional() critical?: boolean;
}

export class TextVisualDto {
  @ApiProperty({ enum: ['text'] }) kind: 'text';
  @ApiProperty({ description: 'Text to read out, e.g. a frequency or registration' })
  text: string;
  @ApiPropertyOptional() caption?: string;
}

export class PatternVisualDto {
  @ApiProperty({ enum: ['pattern'] }) kind: 'pattern';
  @ApiProperty({ enum: ['left', 'right'] }) side: 'left' | 'right';
  @ApiProperty({
    enum: ['overhead', 'upwind', 'crosswind', 'downwind', 'base', 'final', 'leaving'],
  })
  position: 'overhead' | 'upwind' | 'crosswind' | 'downwind' | 'base' | 'final' | 'leaving';
  @ApiProperty() runway: string;
}

export class AirspaceVisualDto {
  @ApiProperty({ enum: ['airspace'] }) kind: 'airspace';
  @ApiProperty({ description: 'VFR reporting point name as in the AIP, e.g. "Delta"' })
  point: string;
  @ApiProperty({ enum: ['inbound', 'outbound'] }) direction: 'inbound' | 'outbound';
}

export class GroundVisualDto {
  @ApiProperty({ enum: ['ground'] }) kind: 'ground';
  @ApiProperty({
    description:
      'Where the aircraft is on the aerodrome chart, worded like the briefing "Position", e.g. "Lined up runway 28"',
  })
  position: string;
}

export class OverheadVisualDto {
  @ApiProperty({ enum: ['overhead'] }) kind: 'overhead';
  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 360,
    description: 'Aircraft heading over the aerodrome on its airspace chart, degrees, 360 = north',
  })
  heading: number;
}

@ApiExtraModels(
  TextVisualDto,
  PatternVisualDto,
  AirspaceVisualDto,
  OverheadVisualDto,
  GroundVisualDto,
)
export class ScenarioStepDto {
  @ApiProperty() id: string;
  @ApiProperty({
    enum: ['basic_drill', 'pilot_request', 'atc_instruction', 'pilot_readback', 'self_announce'],
  })
  type: 'basic_drill' | 'pilot_request' | 'atc_instruction' | 'pilot_readback' | 'self_announce';
  @ApiProperty({ enum: ['pilot', 'atc'] }) speaker: 'pilot' | 'atc';
  @ApiProperty() prompt: string;
  @ApiPropertyOptional() atcText?: string;
  @ApiPropertyOptional({
    description:
      'ATC audio in the frontend public folder: /audio/atc/<hash of atcText>.mp3, so every variant has its own file',
  })
  atcAudio?: string;
  @ApiPropertyOptional({
    description:
      'Readback steps: what ATC says when the readback misses a critical element ("<callsign>, negative, I say again, …"). Play it and let the user read back again.',
  })
  atcCorrection?: string;
  @ApiPropertyOptional({ description: 'ATC audio of atcCorrection, same path rule as atcAudio' })
  atcCorrectionAudio?: string;
  @ApiProperty() expectedPilotResponse: string;
  @ApiProperty({ type: [RequiredElementDto] }) requiredElements: RequiredElementDto[];
  @ApiPropertyOptional({ type: [String] }) criticalElements?: string[];
  @ApiPropertyOptional() phraseologyReferenceId?: string;
  @ApiPropertyOptional({
    description:
      'UI metadata, does not affect scoring. Without it the practice screen shows the aerodrome ground chart at the briefing Position.',
    oneOf: [
      { $ref: getSchemaPath(TextVisualDto) },
      { $ref: getSchemaPath(PatternVisualDto) },
      { $ref: getSchemaPath(AirspaceVisualDto) },
      { $ref: getSchemaPath(OverheadVisualDto) },
      { $ref: getSchemaPath(GroundVisualDto) },
    ],
    discriminator: {
      propertyName: 'kind',
      mapping: {
        text: getSchemaPath(TextVisualDto),
        pattern: getSchemaPath(PatternVisualDto),
        airspace: getSchemaPath(AirspaceVisualDto),
        overhead: getSchemaPath(OverheadVisualDto),
        ground: getSchemaPath(GroundVisualDto),
      },
    },
  })
  visual?:
    TextVisualDto | PatternVisualDto | AirspaceVisualDto | OverheadVisualDto | GroundVisualDto;
}

export class ScenarioSummaryDto {
  @ApiProperty() id: string;
  @ApiProperty() title: string;
  @ApiProperty() packId: string;
  @ApiProperty({ enum: ['easy', 'medium', 'hard'] }) difficulty: 'easy' | 'medium' | 'hard';
  @ApiProperty() estimatedDurationSec: number;
  @ApiProperty() objective: string;
  @ApiProperty() stepCount: number;
  @ApiProperty({ description: 'How many variants (aerodrome, weather, aircraft) the scenario has' })
  variantCount: number;
}

export class ScenarioDto {
  @ApiProperty() id: string;
  @ApiProperty() title: string;
  @ApiProperty() packId: string;
  @ApiProperty({ enum: ['easy', 'medium', 'hard'] }) difficulty: 'easy' | 'medium' | 'hard';
  @ApiProperty() estimatedDurationSec: number;
  @ApiProperty() objective: string;
  @ApiPropertyOptional({ type: [BriefingItemDto] }) briefing?: BriefingItemDto[];
  @ApiProperty({ type: PhraseologyNoteDto }) phraseologyNote: PhraseologyNoteDto;
  @ApiProperty({ type: [ScenarioStepDto] }) steps: ScenarioStepDto[];
  @ApiProperty({
    description:
      'Key of the variant this scenario was rendered for (aerodrome, weather, aircraft); send it with every attempt. Empty for a scenario without variants.',
    example: 'EPPO.w1.sp-tfa',
  })
  variant: string;
  @ApiProperty({
    type: [String],
    description: 'Keys of all variants of the scenario, the first one is the default',
  })
  variants: string[];
}

export class PracticePackDto {
  @ApiProperty() id: string;
  @ApiProperty() title: string;
  @ApiProperty() description: string;
  @ApiProperty() order: number;
  @ApiPropertyOptional() recommendedForBeginners?: boolean;
  @ApiProperty({ type: [ScenarioSummaryDto] }) scenarios: ScenarioSummaryDto[];
}
