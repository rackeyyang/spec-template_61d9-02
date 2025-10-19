import express from 'express';
import { SubscriptionService } from '../services/subscription';
import { authenticateToken } from '../middleware/auth';
import { ApiResponse } from '../utils/response';
import { logger } from '../utils/logger';
import {
  validateSubscriptionData,
  validateUpdateSubscriptionData,
  validateSubscriptionFilters,
  validateSubscriptionSort,
  validateBulkSubscriptionOperation,
  SubscriptionNotFoundError,
  ChannelNotFoundError,
  ChannelInactiveError,
  DuplicateSubscriptionError,
  SubscriptionAccessDeniedError,
  formatSubscriptionWithChannelForAPI,
} from '../models/subscription';

const router = express.Router();

/**
 * @route POST /api/subscriptions
 * @desc Create a new subscription
 * @access Private
 */
router.post('/', authenticateToken, async (req, res) => {
  try {
    const subscriptionData = validateSubscriptionData({
      ...req.body,
      userId: req.user!.userId,
    });

    const subscription = await SubscriptionService.createSubscription(subscriptionData);

    logger.info('Subscription created', {
      userId: req.user!.userId,
      channelId: subscriptionData.channelId,
      subscriptionId: subscription.id,
    });

    res.status(201).json(ApiResponse.success(subscription, 'Successfully subscribed to channel'));
  } catch (error: any) {
    logger.error('Failed to create subscription', {
      userId: req.user!.userId,
      error: error.message,
      body: req.body,
    });

    if (error instanceof ChannelNotFoundError) {
      return res.status(404).json(ApiResponse.error('Channel not found', 'CHANNEL_NOT_FOUND'));
    }

    if (error instanceof ChannelInactiveError) {
      return res.status(400).json(ApiResponse.error('Channel is not active', 'CHANNEL_INACTIVE'));
    }

    if (error instanceof DuplicateSubscriptionError) {
      return res.status(409).json(ApiResponse.error('Already subscribed to this channel', 'DUPLICATE_SUBSCRIPTION'));
    }

    if (error.message.includes('Maximum subscriptions limit')) {
      return res.status(400).json(ApiResponse.error('Maximum subscriptions limit reached', 'LIMIT_EXCEEDED'));
    }

    res.status(400).json(ApiResponse.error(error.message || 'Failed to create subscription'));
  }
});

/**
 * @route GET /api/subscriptions
 * @desc Get user subscriptions with pagination and filtering
 * @access Private
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    
    // Parse filters
    let filters;
    try {
      filters = validateSubscriptionFilters({
        category: req.query.category,
        language: req.query.language,
        isActive: req.query.isActive ? req.query.isActive === 'true' : undefined,
        notifications: req.query.notifications ? req.query.notifications === 'true' : undefined,
        subscribedAfter: req.query.subscribedAfter ? new Date(req.query.subscribedAfter as string) : undefined,
        subscribedBefore: req.query.subscribedBefore ? new Date(req.query.subscribedBefore as string) : undefined,
      });
    } catch (filterError) {
      return res.status(400).json(ApiResponse.error('Invalid filter parameters'));
    }

    // Parse sort
    let sort;
    try {
      sort = validateSubscriptionSort({
        field: req.query.sortField || 'subscribedAt',
        order: req.query.sortOrder || 'desc',
      });
    } catch (sortError) {
      return res.status(400).json(ApiResponse.error('Invalid sort parameters'));
    }

    const result = await SubscriptionService.getUserSubscriptions(
      req.user!.userId,
      page,
      limit,
      filters,
      sort
    );

    const formattedSubscriptions = result.subscriptions.map(formatSubscriptionWithChannelForAPI);

    res.json(ApiResponse.success({
      subscriptions: formattedSubscriptions,
      pagination: {
        page,
        limit,
        total: result.total,
        hasMore: result.hasMore,
      },
    }));
  } catch (error: any) {
    logger.error('Failed to fetch subscriptions', {
      userId: req.user!.userId,
      error: error.message,
      query: req.query,
    });

    res.status(500).json(ApiResponse.error('Failed to fetch subscriptions'));
  }
});

/**
 * @route GET /api/subscriptions/stats
 * @desc Get user subscription statistics
 * @access Private
 */
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    const stats = await SubscriptionService.getUserSubscriptionStats(req.user!.userId);

    res.json(ApiResponse.success(stats));
  } catch (error: any) {
    logger.error('Failed to fetch subscription stats', {
      userId: req.user!.userId,
      error: error.message,
    });

    res.status(500).json(ApiResponse.error('Failed to fetch subscription statistics'));
  }
});

/**
 * @route GET /api/subscriptions/activity
 * @desc Get subscription activity feed
 * @access Private
 */
router.get('/activity', authenticateToken, async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;

    const result = await SubscriptionService.getSubscriptionActivityFeed(
      req.user!.userId,
      page,
      limit
    );

    res.json(ApiResponse.success({
      activities: result.activities,
      pagination: {
        page,
        limit,
        total: result.total,
        hasMore: result.hasMore,
      },
    }));
  } catch (error: any) {
    logger.error('Failed to fetch subscription activity', {
      userId: req.user!.userId,
      error: error.message,
    });

    res.status(500).json(ApiResponse.error('Failed to fetch subscription activity'));
  }
});

/**
 * @route GET /api/subscriptions/recommendations
 * @desc Get recommended channels based on user subscriptions
 * @access Private
 */
router.get('/recommendations', authenticateToken, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit as string) || 10;
    const recommendations = await SubscriptionService.getRecommendedChannels(
      req.user!.userId,
      limit
    );

    res.json(ApiResponse.success(recommendations));
  } catch (error: any) {
    logger.error('Failed to fetch subscription recommendations', {
      userId: req.user!.userId,
      error: error.message,
    });

    res.status(500).json(ApiResponse.error('Failed to fetch recommendations'));
  }
});

/**
 * @route PUT /api/subscriptions/:id
 * @desc Update subscription settings
 * @access Private
 */
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const subscriptionId = req.params.id;
    const updateData = validateUpdateSubscriptionData(req.body);

    const subscription = await SubscriptionService.updateSubscription(
      subscriptionId,
      req.user!.userId,
      updateData
    );

    logger.info('Subscription updated', {
      userId: req.user!.userId,
      subscriptionId,
      updateData,
    });

    res.json(ApiResponse.success(subscription, 'Subscription updated successfully'));
  } catch (error: any) {
    logger.error('Failed to update subscription', {
      userId: req.user!.userId,
      subscriptionId: req.params.id,
      error: error.message,
      body: req.body,
    });

    if (error instanceof SubscriptionNotFoundError) {
      return res.status(404).json(ApiResponse.error('Subscription not found', 'SUBSCRIPTION_NOT_FOUND'));
    }

    if (error instanceof SubscriptionAccessDeniedError) {
      return res.status(403).json(ApiResponse.error('Access denied to this subscription', 'ACCESS_DENIED'));
    }

    res.status(400).json(ApiResponse.error(error.message || 'Failed to update subscription'));
  }
});

/**
 * @route DELETE /api/subscriptions/:id
 * @desc Delete subscription (unsubscribe)
 * @access Private
 */
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const subscriptionId = req.params.id;

    await SubscriptionService.deleteSubscription(subscriptionId, req.user!.userId);

    logger.info('Subscription deleted', {
      userId: req.user!.userId,
      subscriptionId,
    });

    res.json(ApiResponse.success(null, 'Successfully unsubscribed from channel'));
  } catch (error: any) {
    logger.error('Failed to delete subscription', {
      userId: req.user!.userId,
      subscriptionId: req.params.id,
      error: error.message,
    });

    if (error instanceof SubscriptionNotFoundError) {
      return res.status(404).json(ApiResponse.error('Subscription not found', 'SUBSCRIPTION_NOT_FOUND'));
    }

    if (error instanceof SubscriptionAccessDeniedError) {
      return res.status(403).json(ApiResponse.error('Access denied to this subscription', 'ACCESS_DENIED'));
    }

    res.status(500).json(ApiResponse.error('Failed to unsubscribe from channel'));
  }
});

/**
 * @route GET /api/subscriptions/check/:channelId
 * @desc Check if user is subscribed to a channel
 * @access Private
 */
router.get('/check/:channelId', authenticateToken, async (req, res) => {
  try {
    const channelId = req.params.channelId;
    const isSubscribed = await SubscriptionService.isUserSubscribed(
      req.user!.userId,
      channelId
    );

    res.json(ApiResponse.success({ isSubscribed }));
  } catch (error: any) {
    logger.error('Failed to check subscription status', {
      userId: req.user!.userId,
      channelId: req.params.channelId,
      error: error.message,
    });

    res.status(500).json(ApiResponse.error('Failed to check subscription status'));
  }
});

/**
 * @route POST /api/subscriptions/bulk
 * @desc Bulk subscribe to multiple channels
 * @access Private
 */
router.post('/bulk', authenticateToken, async (req, res) => {
  try {
    const operation = validateBulkSubscriptionOperation(req.body);
    const result = await SubscriptionService.bulkSubscribe(req.user!.userId, operation);

    logger.info('Bulk subscription completed', {
      userId: req.user!.userId,
      successful: result.successful.length,
      failed: result.failed.length,
    });

    res.json(ApiResponse.success(result, 'Bulk subscription completed'));
  } catch (error: any) {
    logger.error('Failed to bulk subscribe', {
      userId: req.user!.userId,
      error: error.message,
      body: req.body,
    });

    res.status(400).json(ApiResponse.error(error.message || 'Failed to bulk subscribe'));
  }
});

/**
 * @route DELETE /api/subscriptions/bulk
 * @desc Bulk unsubscribe from multiple channels
 * @access Private
 */
router.delete('/bulk', authenticateToken, async (req, res) => {
  try {
    const { channelIds } = req.body;
    
    if (!Array.isArray(channelIds) || channelIds.length === 0) {
      return res.status(400).json(ApiResponse.error('Channel IDs array is required'));
    }

    const result = await SubscriptionService.bulkUnsubscribe(req.user!.userId, channelIds);

    logger.info('Bulk unsubscription completed', {
      userId: req.user!.userId,
      successful: result.successful.length,
      failed: result.failed.length,
    });

    res.json(ApiResponse.success(result, 'Bulk unsubscription completed'));
  } catch (error: any) {
    logger.error('Failed to bulk unsubscribe', {
      userId: req.user!.userId,
      error: error.message,
      body: req.body,
    });

    res.status(500).json(ApiResponse.error('Failed to bulk unsubscribe'));
  }
});

/**
 * @route GET /api/subscriptions/export
 * @desc Export user subscriptions
 * @access Private
 */
router.get('/export', authenticateToken, async (req, res) => {
  try {
    const exportData = await SubscriptionService.exportUserSubscriptions(req.user!.userId);

    logger.info('Subscriptions exported', {
      userId: req.user!.userId,
      count: exportData.totalCount,
    });

    // Set headers for file download
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="subscriptions.json"');
    
    res.json(exportData);
  } catch (error: any) {
    logger.error('Failed to export subscriptions', {
      userId: req.user!.userId,
      error: error.message,
    });

    res.status(500).json(ApiResponse.error('Failed to export subscriptions'));
  }
});

export default router;