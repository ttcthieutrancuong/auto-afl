import { prisma } from '@/lib/db/prisma';

const RULE_CATEGORIES = [
  'VIDEO_FILE',
  'VIDEO_METADATA',
  'PRODUCT_ASSOCIATION',
  'CREATOR_AUTHORIZATION',
  'PUBLICATION_STATE',
  'PERFORMANCE_THRESHOLD',
  'ATTRIBUTION_THRESHOLD',
] as const;
const OPERATORS = [
  'EQUALS',
  'NOT_EQUALS',
  'GREATER_THAN',
  'GREATER_THAN_OR_EQUAL',
  'LESS_THAN',
  'LESS_THAN_OR_EQUAL',
  'IN',
  'EXISTS',
] as const;

export const ruleInputSchema = {
  key: (value: string) => value.trim().length > 0 && value.length <= 120,
  label: (value: string) => value.trim().length > 0 && value.length <= 240,
  category: RULE_CATEGORIES,
  operator: OPERATORS,
};

type RuleInput = {
  key: string;
  label: string;
  category: (typeof RULE_CATEGORIES)[number];
  operator: (typeof OPERATORS)[number];
  expectedValue: unknown;
  unit?: string | null;
  severity?: string;
};

type TestContext = {
  asset: {
    status: string;
    mimeType: string;
    width: number | null;
    height: number | null;
    frameRate: unknown;
    durationSeconds: unknown;
    productId: string | null;
    creatorId: string | null;
  };
  product: { id: string; providerProductId: string; title: string } | null;
  creator: { id: string; authorizationStatus: string } | null;
  publication: { publicationState: string } | null;
  metrics: Record<string, unknown> | null;
};

function numeric(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const result = Number(value);
  return Number.isFinite(result) ? result : null;
}

function valueForKey(key: string, context: TestContext): unknown {
  const values: Record<string, unknown> = {
    'video_file.status': context.asset.status,
    'video_file.mime_type': context.asset.mimeType,
    'video_file.width': context.asset.width,
    'video_file.height': context.asset.height,
    'video_metadata.frame_rate': numeric(context.asset.frameRate),
    'video_metadata.duration_seconds': numeric(context.asset.durationSeconds),
    'product.exists': context.product !== null,
    'product.id': context.product?.id,
    'product.provider_product_id': context.product?.providerProductId,
    'creator.exists': context.creator !== null,
    'creator.authorization_status': context.creator?.authorizationStatus,
    'publication.state': context.publication?.publicationState,
  };
  return values[key] ?? context.metrics?.[key] ?? null;
}

function compare(
  actual: unknown,
  operator: RuleInput['operator'],
  expected: unknown,
) {
  if (operator === 'EXISTS')
    return (actual !== null && actual !== undefined) === Boolean(expected);
  if (operator === 'IN')
    return (
      Array.isArray(expected) &&
      expected.some((value) => String(value) === String(actual))
    );
  if (operator === 'EQUALS') return String(actual) === String(expected);
  if (operator === 'NOT_EQUALS') return String(actual) !== String(expected);
  const left = numeric(actual);
  const right = numeric(expected);
  if (left === null || right === null) return false;
  if (operator === 'GREATER_THAN') return left > right;
  if (operator === 'GREATER_THAN_OR_EQUAL') return left >= right;
  if (operator === 'LESS_THAN') return left < right;
  return left <= right;
}

function resultFor(rule: RuleInput, actual: unknown) {
  if (actual === null || actual === undefined) {
    return {
      status:
        rule.severity === 'OPTIONAL'
          ? 'NOT_APPLICABLE'
          : rule.category === 'PERFORMANCE_THRESHOLD' ||
              rule.category === 'ATTRIBUTION_THRESHOLD'
            ? 'BLOCKED'
            : 'NOT_APPLICABLE',
      errorCode: 'DATA_UNAVAILABLE',
      evidence: {
        source: 'AFF',
        reason: 'Required value is unavailable; it was not treated as zero.',
      },
    } as const;
  }
  const passed = compare(actual, rule.operator, rule.expectedValue);
  return {
    status: passed
      ? 'PASSED'
      : rule.severity === 'WARNING'
        ? 'WARNING'
        : 'FAILED',
    errorCode: passed ? undefined : 'RULE_NOT_SATISFIED',
    evidence: { source: 'AFF', ruleKey: rule.key },
  } as const;
}

function aggregateNullable(values: unknown[], mode: 'number' | 'decimal') {
  const present = values
    .map(numeric)
    .filter((value): value is number => value !== null);
  if (present.length === 0) return null;
  const total = present.reduce((sum, value) => sum + value, 0);
  return mode === 'decimal' ? total.toFixed(4) : total;
}

export async function createVideoTest(input: {
  organizationId: string;
  campaignId: string;
  videoAssetId: string;
  productId: string;
  name: string;
  variantKey?: string;
  rules: RuleInput[];
}) {
  const asset = await prisma.videoAsset.findFirst({
    where: { id: input.videoAssetId, organizationId: input.organizationId },
    select: {
      id: true,
      campaignId: true,
      productId: true,
      status: true,
      campaign: { select: { shopConnectionId: true } },
    },
  });
  const product = await prisma.product.findFirst({
    where: {
      id: input.productId,
      shopConnectionId: asset?.campaign.shopConnectionId,
    },
    select: { id: true },
  });
  const campaign = await prisma.campaign.findFirst({
    where: {
      id: input.campaignId,
      organizationId: input.organizationId,
      shopConnectionId: asset?.campaign.shopConnectionId,
    },
    select: { id: true },
  });
  if (
    !asset ||
    !campaign ||
    !product ||
    asset.campaignId !== input.campaignId ||
    asset.status !== 'READY'
  )
    throw new Error(
      'Video asset, campaign, and product must belong to the same organization/shop, and the asset must be READY.',
    );
  return prisma.$transaction(async (tx) => {
    const test = await tx.videoTest.create({
      data: {
        campaignId: input.campaignId,
        videoAssetId: input.videoAssetId,
        productId: input.productId,
        name: input.name.trim(),
        variantKey: input.variantKey?.trim() || undefined,
        status: 'READY',
        definitionVersion: 1,
      },
    });
    await tx.testRule.createMany({
      data: input.rules.map((rule) => ({
        videoTestId: test.id,
        key: rule.key.trim(),
        label: rule.label.trim(),
        category: rule.category,
        operator: rule.operator,
        expectedValue: rule.expectedValue as never,
        unit: rule.unit,
        severity: rule.severity || 'BLOCKING',
        version: 1,
      })),
    });
    return tx.videoTest.findUnique({
      where: { id: test.id },
      include: { rules: true },
    });
  });
}

export async function replaceVideoTestRules(
  videoTestId: string,
  rules: RuleInput[],
) {
  return prisma.$transaction(async (tx) => {
    const test = await tx.videoTest.findUnique({
      where: { id: videoTestId },
      select: { definitionVersion: true, status: true },
    });
    if (!test || test.status === 'ARCHIVED')
      throw new Error('Archived or missing video test cannot be edited.');
    const version = test.definitionVersion + 1;
    await tx.testRule.updateMany({
      where: { videoTestId, isActive: true },
      data: { isActive: false },
    });
    await tx.testRule.createMany({
      data: rules.map((rule) => ({
        videoTestId,
        key: rule.key.trim(),
        label: rule.label.trim(),
        category: rule.category,
        operator: rule.operator,
        expectedValue: rule.expectedValue as never,
        unit: rule.unit,
        severity: rule.severity || 'BLOCKING',
        version,
      })),
    });
    return tx.videoTest.update({
      where: { id: videoTestId },
      data: { definitionVersion: version, status: 'READY' },
      include: { rules: { where: { isActive: true } } },
    });
  });
}

async function buildContext(
  videoTestId: string,
  windowStart?: Date,
  windowEnd?: Date,
): Promise<TestContext> {
  const test = await prisma.videoTest.findUnique({
    where: { id: videoTestId },
    include: {
      videoAsset: true,
      product: { select: { id: true, providerProductId: true, title: true } },
      tiktokVideoReference: { select: { publicationState: true } },
    },
  });
  if (!test) throw new Error('Video test not found.');
  const creator = test.videoAsset.creatorId
    ? await prisma.creatorReference.findUnique({
        where: { id: test.videoAsset.creatorId },
        select: { id: true, authorizationStatus: true },
      })
    : null;
  const snapshots =
    test.tiktokVideoReferenceId && windowStart && windowEnd
      ? await prisma.attributionSnapshot.findMany({
          where: {
            tiktokVideoReferenceId: test.tiktokVideoReferenceId,
            intervalStart: { gte: windowStart },
            intervalEnd: { lte: windowEnd },
          },
          select: {
            directVideoGmv: true,
            videoAttributedGmv: true,
            indirectVideoGmv: true,
            attributedSkuOrders: true,
            videoViews: true,
            productClicks: true,
            productImpressions: true,
          },
          orderBy: { intervalEnd: 'desc' },
        })
      : [];
  const metrics = snapshots.length
    ? {
        'performance.video_views': aggregateNullable(
          snapshots.map((row) => row.videoViews),
          'number',
        ),
        'performance.product_clicks': aggregateNullable(
          snapshots.map((row) => row.productClicks),
          'number',
        ),
        'performance.product_impressions': aggregateNullable(
          snapshots.map((row) => row.productImpressions),
          'number',
        ),
        'attribution.direct_video_gmv': aggregateNullable(
          snapshots.map((row) => row.directVideoGmv),
          'decimal',
        ),
        'attribution.video_attributed_gmv': aggregateNullable(
          snapshots.map((row) => row.videoAttributedGmv),
          'decimal',
        ),
        'attribution.indirect_video_gmv': aggregateNullable(
          snapshots.map((row) => row.indirectVideoGmv),
          'decimal',
        ),
        'attribution.attributed_sku_orders': aggregateNullable(
          snapshots.map((row) => row.attributedSkuOrders),
          'number',
        ),
      }
    : null;
  return {
    asset: {
      status: test.videoAsset.status,
      mimeType: test.videoAsset.mimeType,
      width: test.videoAsset.width,
      height: test.videoAsset.height,
      frameRate: test.videoAsset.frameRate,
      durationSeconds: test.videoAsset.durationSeconds,
      productId: test.videoAsset.productId,
      creatorId: test.videoAsset.creatorId,
    },
    product: test.product,
    creator,
    publication: test.tiktokVideoReference,
    metrics,
  };
}

function overallStatus(statuses: string[]) {
  if (statuses.includes('BLOCKED')) return 'BLOCKED';
  if (statuses.includes('FAILED')) return 'FAILED';
  if (statuses.includes('WARNING')) return 'WARNING';
  if (statuses.every((status) => status === 'NOT_APPLICABLE'))
    return 'NOT_APPLICABLE';
  return 'PASSED';
}

export async function runVideoTest(input: {
  videoTestId: string;
  userId: string;
  windowStart?: Date;
  windowEnd?: Date;
}) {
  const test = await prisma.videoTest.findUnique({
    where: { id: input.videoTestId },
    include: {
      rules: { where: { isActive: true }, orderBy: { key: 'asc' } },
      videoAsset: true,
    },
  });
  if (!test || test.status === 'ARCHIVED')
    throw new Error('Archived or missing video test cannot run.');
  if (test.videoAsset.status !== 'READY')
    throw new Error('Video asset must be READY before a test can run.');
  if (
    test.rules.some(
      (rule) =>
        (rule.category === 'PERFORMANCE_THRESHOLD' ||
          rule.category === 'ATTRIBUTION_THRESHOLD') &&
        (!input.windowStart || !input.windowEnd),
    )
  )
    throw new Error(
      'A fixed data window is required for performance and attribution rules.',
    );
  const context = await buildContext(
    input.videoTestId,
    input.windowStart,
    input.windowEnd,
  );
  const ruleSnapshot = test.rules.map((rule) => ({
    id: rule.id,
    key: rule.key,
    label: rule.label,
    category: rule.category,
    operator: rule.operator,
    expectedValue: rule.expectedValue,
    unit: rule.unit,
    severity: rule.severity,
    version: rule.version,
  }));
  const evaluated = test.rules
    .map((rule) => ({ rule, actual: valueForKey(rule.key, context) }))
    .map(({ rule, actual }) => ({
      rule,
      actual,
      result: resultFor(rule, actual),
    }));
  const resultStatus = overallStatus(
    evaluated.map((item) => item.result.status),
  );
  return prisma.$transaction(async (tx) => {
    const run = await tx.testRun.create({
      data: {
        videoTestId: input.videoTestId,
        startedById: input.userId,
        executionStatus: 'RUNNING',
        dataWindowStart: input.windowStart,
        dataWindowEnd: input.windowEnd,
        ruleVersion: test.definitionVersion,
        ruleSnapshot: ruleSnapshot as never,
        startedAt: new Date(),
      },
    });
    await tx.testResult.createMany({
      data: evaluated.map(({ rule, actual, result }) => ({
        testRunId: run.id,
        testRuleId: rule.id,
        ruleKey: rule.key,
        ruleVersion: rule.version,
        status: result.status,
        expectedValue: rule.expectedValue as never,
        actualValue: actual as never,
        unit: rule.unit,
        evidence: result.evidence,
        errorCode: result.errorCode,
      })),
    });
    await tx.testRun.update({
      where: { id: run.id },
      data: {
        executionStatus: 'COMPLETED',
        resultStatus,
        completedAt: new Date(),
      },
    });
    await tx.videoTest.update({
      where: { id: input.videoTestId },
      data: {
        status:
          resultStatus === 'BLOCKED'
            ? 'BLOCKED'
            : resultStatus === 'FAILED'
              ? 'FAILED'
              : 'PASSED',
      },
    });
    await tx.auditLog.create({
      data: {
        organizationId: (await tx.videoTest.findUnique({
          where: { id: input.videoTestId },
          select: { campaign: { select: { organizationId: true } } },
        }))!.campaign.organizationId,
        actorId: input.userId,
        action: 'VIDEO_TEST_RUN_COMPLETED',
        entityType: 'TestRun',
        entityId: run.id,
        metadata: { resultStatus, ruleVersion: test.definitionVersion },
      },
    });
    return tx.testRun.findUnique({
      where: { id: run.id },
      include: { results: { orderBy: { ruleKey: 'asc' } } },
    });
  });
}

export async function overrideTestResult(input: {
  testRunId: string;
  testResultId: string;
  userId: string;
  status: 'PASSED' | 'FAILED' | 'WARNING' | 'BLOCKED' | 'NOT_APPLICABLE';
  reason: string;
}) {
  if (!input.reason.trim()) throw new Error('An override reason is required.');
  return prisma.$transaction(async (tx) => {
    const result = await tx.testResult.findFirst({
      where: { id: input.testResultId, testRunId: input.testRunId },
      include: {
        testRun: { include: { videoTest: { include: { campaign: true } } } },
      },
    });
    if (!result) throw new Error('Test result not found.');
    await tx.testResult.update({
      where: { id: result.id },
      data: {
        manualOverrideStatus: input.status,
        manualOverrideReason: input.reason.trim(),
        manualOverriddenById: input.userId,
        manualOverriddenAt: new Date(),
      },
    });
    const results = await tx.testResult.findMany({
      where: { testRunId: input.testRunId },
      select: { status: true, manualOverrideStatus: true },
    });
    const finalStatus = overallStatus(
      results.map((item) => item.manualOverrideStatus || item.status),
    );
    await tx.testRun.update({
      where: { id: input.testRunId },
      data: { resultStatus: finalStatus },
    });
    await tx.videoTest.update({
      where: { id: result.testRun.videoTestId },
      data: {
        status:
          finalStatus === 'BLOCKED'
            ? 'BLOCKED'
            : finalStatus === 'FAILED'
              ? 'FAILED'
              : 'PASSED',
      },
    });
    await tx.auditLog.create({
      data: {
        organizationId: result.testRun.videoTest.campaign.organizationId,
        actorId: input.userId,
        action: 'VIDEO_TEST_RESULT_OVERRIDDEN',
        entityType: 'TestResult',
        entityId: result.id,
        metadata: { status: input.status, reason: input.reason.trim() },
      },
    });
    return tx.testResult.findUnique({ where: { id: result.id } });
  });
}
