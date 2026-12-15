// Fecha y hora: 2026-12-02 15:47:30-04:00 (America/Caracas)
import { useCallback, useMemo } from 'react';
import {
  useEnqueueOutboundMessageMutation,
  useLogOutboundMessageMutation,
  useMessageTemplates,
  useUpdateMessageQueueMutation,
} from '@/data/queries';
import {
  buildChannelTargetUrl,
  getDefaultMessageTemplate,
  renderProgrammedMessage,
  type RenderedProgrammedMessage,
} from '@/domain/message-templates';
import { getCaracasNow } from '@/domain/time-caracas';
import type {
  BotDpanaSoftSendResult,
  BotDpanaSoftStatus,
  MessageActorRole,
  MessageTemplate,
  MessageTemplateKey,
  OutboundDeliveryChannel,
  OutboundMessageQueueItem,
} from '@/domain/types';
import { useAppStore } from '@/store/useAppStore';

export interface DispatchMessageOptions {
  templateKey: MessageTemplateKey;
  variables: Record<string, string | number | undefined | null>;
  recipientOverride?: string | null;
  recipientLabel?: string | null;
  shareUrl?: string;
  businessId?: string | null;
  offerId?: string | null;
  rawBusinessId?: string | null;
  sourceContext: string;
  copyToClipboard?: boolean;
  useNativeShare?: boolean;
  skipOpen?: boolean;
  deliveryChannelOverride?: OutboundDeliveryChannel;
}

export interface DispatchMessageResult extends RenderedProgrammedMessage {
  copiedToClipboard: boolean;
  opened: boolean;
  deliveryChannelUsed: OutboundDeliveryChannel;
  botResult?: BotDpanaSoftSendResult;
}

export interface EnqueueAdminMessageOptions {
  templateKey: MessageTemplateKey;
  variables: Record<string, string | number | undefined | null>;
  recipientPhone: string;
  recipientName: string;
  sectorLabel?: string | null;
  businessId?: string | null;
  offerId?: string | null;
  rawBusinessId?: string | null;
  sourceContext: string;
}

function safeOpenUrl(url: string, channel: RenderedProgrammedMessage['channel']): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (channel === 'email') {
      window.location.assign(url);
      return true;
    }
    const opened = window.open(url, '_blank', 'noopener,noreferrer');
    return Boolean(opened);
  } catch {
    return false;
  }
}

async function safeCopyClipboard(text: string): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
    return false;
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function useProgrammedMessenger() {
  const { data: templates = [] } = useMessageTemplates();
  const logMutation = useLogOutboundMessageMutation();
  const enqueueMutation = useEnqueueOutboundMessageMutation();
  const updateQueueMutation = useUpdateMessageQueueMutation();

  const adminSession = useAppStore((s) => s.adminSession);
  const merchantSession = useAppStore((s) => s.merchantSession);
  const visitorIdentity = useAppStore((s) => s.visitorIdentity);
  const adminQueueMode = useAppStore((s) => s.adminQueueMode);
  const outboundDeliveryChannel = useAppStore((s) => s.outboundDeliveryChannel);

  const fetchBotDpanaSoftStatus = useCallback(async (): Promise<BotDpanaSoftStatus> => {
    try {
      const res = await fetch('/api/bot-send?action=status&system=esmasbarato');
      const data = (await res.json().catch(() => null)) as BotDpanaSoftStatus | null;
      if (data && typeof data.dailyLimit === 'number') return data;
    } catch {
      // ignore network error
    }
    return {
      ok: false,
      configured: false,
      systemKey: 'esmasbarato',
      dailySentCount: 0,
      dailyLimit: 200,
      hasMetaTemplate: false,
      metaTemplateName: null,
    };
  }, []);

  const sendViaBotDpanaSoft = useCallback(
    async (params: {
      recipientPhone: string;
      recipientName?: string | null;
      text: string;
      sourceContext: string;
      templateKey?: MessageTemplateKey;
      idempotencyKey?: string;
    }): Promise<BotDpanaSoftSendResult> => {
      try {
        const hostname =
          typeof window !== 'undefined' && window.location?.hostname
            ? window.location.hostname
            : 'encatia.esmasbarato.com';
        const res = await fetch('/api/bot-send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            recipientPhone: params.recipientPhone,
            recipientName: params.recipientName ?? undefined,
            text: params.text,
            sourceSystem: 'esmasbarato',
            sourceDomain: hostname,
            sourceContext: params.sourceContext,
            templateKey: params.templateKey,
            metaTemplateParams: params.recipientName ? [params.recipientName] : undefined,
            preferTemplateIfOutside24h: true,
            idempotencyKey: params.idempotencyKey,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as BotDpanaSoftSendResult;
        if (!res.ok || !data.ok) {
          return {
            ok: false,
            code: data.code || `HTTP_${res.status}`,
            error: data.error || `Bot dPanaSoft respondió con error (${res.status}).`,
            canFallbackToWaMe: data.canFallbackToWaMe !== false,
            dailySentCount: data.dailySentCount,
            dailyLimit: data.dailyLimit,
          };
        }
        return data;
      } catch (err) {
        return {
          ok: false,
          code: 'NETWORK_ERROR',
          error:
            err instanceof Error
              ? err.message
              : 'No se pudo conectar con /api/bot-send (botdpanasoft).',
          canFallbackToWaMe: true,
        };
      }
    },
    [],
  );

  const templateMap = useMemo(() => {
    const map = new Map<MessageTemplateKey, MessageTemplate>();
    for (const tpl of templates) {
      map.set(tpl.key, tpl);
    }
    return map;
  }, [templates]);

  const getTemplate = useCallback(
    (key: MessageTemplateKey): MessageTemplate => {
      return templateMap.get(key) ?? getDefaultMessageTemplate(key);
    },
    [templateMap],
  );

  const actorRole: MessageActorRole = adminSession.authenticated
    ? adminSession.role
    : merchantSession
      ? 'merchant'
      : 'visitor';

  const previewMessage = useCallback(
    (params: {
      templateKey: MessageTemplateKey;
      variables: Record<string, string | number | undefined | null>;
      recipientOverride?: string | null;
      shareUrl?: string;
    }): RenderedProgrammedMessage => {
      const template = getTemplate(params.templateKey);
      return renderProgrammedMessage({
        template,
        variables: params.variables,
        recipientOverride: params.recipientOverride,
        shareUrl: params.shareUrl,
      });
    },
    [getTemplate],
  );

  const dispatchMessage = useCallback(
    async (options: DispatchMessageOptions): Promise<DispatchMessageResult> => {
      const template = getTemplate(options.templateKey);
      const rendered = renderProgrammedMessage({
        template,
        variables: options.variables,
        recipientOverride: options.recipientOverride,
        shareUrl: options.shareUrl,
      });

      const shouldCopy =
        options.copyToClipboard ||
        rendered.channel === 'instagram' ||
        rendered.channel === 'tiktok' ||
        rendered.channel === 'facebook';

      const copiedToClipboard = shouldCopy
        ? await safeCopyClipboard(rendered.renderedBody)
        : false;

      const effectiveChannel: OutboundDeliveryChannel =
        rendered.channel === 'whatsapp' && actorRole !== 'visitor' && actorRole !== 'merchant'
          ? (options.deliveryChannelOverride ?? outboundDeliveryChannel)
          : 'whatsapp_web';

      // Envío directo vía Bot dPanaSoft (WhatsApp Cloud API) cuando el canal seleccionado es botdpanasoft
      if (effectiveChannel === 'botdpanasoft' && rendered.channel === 'whatsapp' && !options.skipOpen) {
        const botResult = await sendViaBotDpanaSoft({
          recipientPhone: rendered.recipientTarget,
          recipientName: options.recipientLabel ?? null,
          text: rendered.renderedBody,
          sourceContext: options.sourceContext,
          templateKey: rendered.templateKey,
        });

        logMutation.mutate({
          template_key: rendered.templateKey,
          channel: 'whatsapp',
          direction: rendered.direction,
          recipient_target: rendered.recipientTarget,
          recipient_label: options.recipientLabel ?? null,
          business_id: options.businessId ?? null,
          offer_id: options.offerId ?? null,
          raw_business_id: options.rawBusinessId ?? null,
          rendered_subject: rendered.renderedSubject,
          rendered_body: rendered.renderedBody,
          target_url: rendered.targetUrl,
          source_context: botResult.ok
            ? `botdpanasoft_${botResult.deliveryMode ?? 'api'}:${options.sourceContext}`
            : `botdpanasoft_failed_${botResult.code ?? 'err'}:${options.sourceContext}`,
          actor_role: actorRole,
          device_id: visitorIdentity.deviceId || 'unknown',
        });

        return {
          ...rendered,
          copiedToClipboard,
          opened: botResult.ok,
          deliveryChannelUsed: 'botdpanasoft',
          botResult,
        };
      }

      // Registrar de inmediato en bitácora del navegador (no bloqueante ante fallas transitorias)
      logMutation.mutate({
        template_key: rendered.templateKey,
        channel:
          options.useNativeShare && typeof navigator !== 'undefined' && Boolean(navigator.share)
            ? 'web_share'
            : rendered.channel,
        direction: rendered.direction,
        recipient_target: rendered.recipientTarget,
        recipient_label: options.recipientLabel ?? null,
        business_id: options.businessId ?? null,
        offer_id: options.offerId ?? null,
        raw_business_id: options.rawBusinessId ?? null,
        rendered_subject: rendered.renderedSubject,
        rendered_body: rendered.renderedBody,
        target_url: rendered.targetUrl,
        source_context: options.sourceContext,
        actor_role: actorRole,
        device_id: visitorIdentity.deviceId || 'unknown',
      });

      let opened = false;
      if (!options.skipOpen) {
        if (
          options.useNativeShare &&
          typeof navigator !== 'undefined' &&
          typeof navigator.share === 'function'
        ) {
          try {
            await navigator.share({
              title: String(options.variables.nombre_zona || 'esmasbarato.com'),
              text: rendered.renderedBody,
              url: options.shareUrl || String(options.variables.url_sitio || ''),
            });
            opened = true;
            return { ...rendered, copiedToClipboard, opened, deliveryChannelUsed: 'whatsapp_web' };
          } catch {
            // Si cancela o el navegador no soporta navigator.share, continúa al fallback WhatsApp
          }
        }
        opened = safeOpenUrl(rendered.targetUrl, rendered.channel);
      }

      return { ...rendered, copiedToClipboard, opened, deliveryChannelUsed: 'whatsapp_web' };
    },
    [
      actorRole,
      getTemplate,
      logMutation,
      outboundDeliveryChannel,
      sendViaBotDpanaSoft,
      visitorIdentity.deviceId,
    ],
  );

  const enqueueMessage = useCallback(
    async (options: EnqueueAdminMessageOptions): Promise<OutboundMessageQueueItem> => {
      const template = getTemplate(options.templateKey);
      const rendered = renderProgrammedMessage({
        template,
        variables: options.variables,
        recipientOverride: options.recipientPhone,
      });

      const queueRole: 'super_admin' | 'data_loader' =
        adminSession.role === 'data_loader' ? 'data_loader' : 'super_admin';

      return enqueueMutation.mutateAsync({
        template_key: options.templateKey,
        recipient_phone: rendered.recipientTarget,
        recipient_name: options.recipientName,
        sector_label: options.sectorLabel ?? null,
        business_id: options.businessId ?? null,
        offer_id: options.offerId ?? null,
        raw_business_id: options.rawBusinessId ?? null,
        rendered_body: rendered.renderedBody,
        source_context: options.sourceContext,
        queued_by_role: queueRole,
        queued_by_email: adminSession.email ?? null,
      });
    },
    [adminSession.email, adminSession.role, enqueueMutation, getTemplate],
  );

  const dispatchOrEnqueueAdminMessage = useCallback(
    async (
      options: EnqueueAdminMessageOptions & { forceMode?: 'auto' | 'queue' | 'direct' },
    ): Promise<
      | { queued: true; queueItem: OutboundMessageQueueItem; renderedBody: string; targetUrl: string }
      | { queued: false; dispatchResult: DispatchMessageResult }
    > => {
      const useQueue =
        options.forceMode === 'queue' ||
        (options.forceMode !== 'direct' && adminQueueMode);

      if (useQueue) {
        const queueItem = await enqueueMessage(options);
        const targetUrl = buildChannelTargetUrl({
          channel: 'whatsapp',
          recipient: queueItem.recipient_phone,
          body: queueItem.rendered_body,
        });
        return {
          queued: true,
          queueItem,
          renderedBody: queueItem.rendered_body,
          targetUrl,
        };
      }

      const dispatchResult = await dispatchMessage({
        templateKey: options.templateKey,
        variables: options.variables,
        recipientOverride: options.recipientPhone,
        recipientLabel: options.recipientName,
        businessId: options.businessId,
        offerId: options.offerId,
        rawBusinessId: options.rawBusinessId,
        sourceContext: options.sourceContext,
      });
      return {
        queued: false,
        dispatchResult,
      };
    },
    [adminQueueMode, dispatchMessage, enqueueMessage],
  );

  const sendQueuedMessageNow = useCallback(
    async (
      item: OutboundMessageQueueItem,
      editedBody?: string,
      openWhatsApp = true,
      deliveryChannelOverride?: OutboundDeliveryChannel,
    ): Promise<{
      updated: OutboundMessageQueueItem | null;
      targetUrl: string;
      deliveryChannelUsed: OutboundDeliveryChannel;
      botResult?: BotDpanaSoftSendResult;
    }> => {
      const finalBody = (editedBody ?? item.rendered_body).trim();
      const targetUrl = buildChannelTargetUrl({
        channel: 'whatsapp',
        recipient: item.recipient_phone,
        body: finalBody,
      });

      const template = getTemplate(item.template_key);
      const effectiveChannel: OutboundDeliveryChannel =
        openWhatsApp ? (deliveryChannelOverride ?? outboundDeliveryChannel) : 'whatsapp_web';

      if (effectiveChannel === 'botdpanasoft' && openWhatsApp) {
        const botResult = await sendViaBotDpanaSoft({
          recipientPhone: item.recipient_phone,
          recipientName: item.recipient_name,
          text: finalBody,
          sourceContext: `queue_botdpanasoft:${item.source_context}`,
          templateKey: item.template_key,
          idempotencyKey: `queue:${item.id}`,
        });

        logMutation.mutate({
          template_key: item.template_key,
          channel: 'whatsapp',
          direction: template.direction,
          recipient_target: item.recipient_phone,
          recipient_label: item.recipient_name,
          business_id: item.business_id ?? null,
          offer_id: item.offer_id ?? null,
          raw_business_id: item.raw_business_id ?? null,
          rendered_subject: null,
          rendered_body: finalBody,
          target_url: targetUrl,
          source_context: botResult.ok
            ? `botdpanasoft_${botResult.deliveryMode ?? 'api'}:${item.source_context}`
            : `botdpanasoft_failed_${botResult.code ?? 'err'}:${item.source_context}`,
          actor_role: actorRole,
          device_id: visitorIdentity.deviceId || 'unknown',
        });

        if (!botResult.ok) {
          return {
            updated: null,
            targetUrl,
            deliveryChannelUsed: 'botdpanasoft',
            botResult,
          };
        }

        const updated = await updateQueueMutation.mutateAsync({
          id: item.id,
          patch: {
            status: 'sent',
            rendered_body: finalBody,
            sent_at: getCaracasNow().isoCaracas,
          },
        });

        return { updated, targetUrl, deliveryChannelUsed: 'botdpanasoft', botResult };
      }

      logMutation.mutate({
        template_key: item.template_key,
        channel: 'whatsapp',
        direction: template.direction,
        recipient_target: item.recipient_phone,
        recipient_label: item.recipient_name,
        business_id: item.business_id ?? null,
        offer_id: item.offer_id ?? null,
        raw_business_id: item.raw_business_id ?? null,
        rendered_subject: null,
        rendered_body: finalBody,
        target_url: targetUrl,
        source_context: `queue_mobile_dispatch:${item.source_context}`,
        actor_role: actorRole,
        device_id: visitorIdentity.deviceId || 'unknown',
      });

      const updated = await updateQueueMutation.mutateAsync({
        id: item.id,
        patch: {
          status: 'sent',
          rendered_body: finalBody,
          sent_at: getCaracasNow().isoCaracas,
        },
      });

      if (openWhatsApp) {
        safeOpenUrl(targetUrl, 'whatsapp');
      }

      return { updated, targetUrl, deliveryChannelUsed: 'whatsapp_web' };
    },
    [
      actorRole,
      getTemplate,
      logMutation,
      outboundDeliveryChannel,
      sendViaBotDpanaSoft,
      updateQueueMutation,
      visitorIdentity.deviceId,
    ],
  );

  return {
    templates,
    getTemplate,
    previewMessage,
    dispatchMessage,
    enqueueMessage,
    dispatchOrEnqueueAdminMessage,
    sendQueuedMessageNow,
    sendViaBotDpanaSoft,
    fetchBotDpanaSoftStatus,
    adminQueueMode,
    outboundDeliveryChannel,
  };
}
