// Fecha y hora: 2026-12-02 15:50:00-04:00 (America/Caracas)
import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ColumnDef } from '@tanstack/react-table';
import {
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  Eye,
  History,
  ListChecks,
  Mail,
  MessageSquareText,
  Phone,
  RotateCcw,
  Send,
  Share2,
  ShieldCheck,
  SkipForward,
  Smartphone,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  useDeleteMessageQueueMutation,
  useMessageQueue,
  useMessageTemplates,
  useOutboundMessageLogs,
  useResetMessageTemplateMutation,
  useUpdateMessageQueueMutation,
  useUpdateMessageTemplateMutation,
} from '@/data/queries';
import {
  MESSAGE_CHANNEL_LABELS,
  MESSAGE_DIRECTION_LABELS,
  MESSAGE_VARIABLE_DESCRIPTIONS,
  SAMPLE_TEMPLATE_PREVIEW_VARIABLES,
  buildChannelTargetUrl,
  interpolateTemplateText,
} from '@/domain/message-templates';
import { normalizeVenezuelanPhone } from '@/domain/offer-ranking';
import {
  messageTemplateEditSchema,
  templateTestSendSchema,
  type MessageTemplateEditValues,
  type TemplateTestSendValues,
} from '@/domain/schemas';
import { formatCaracasShortDate } from '@/domain/time-caracas';
import type {
  BotDpanaSoftStatus,
  MessageChannel,
  MessageDirection,
  MessageQueueStatus,
  MessageTemplate,
  OutboundDeliveryChannel,
  OutboundMessageLog,
  OutboundMessageQueueItem,
} from '@/domain/types';
import { useProgrammedMessenger } from '@/features/messaging/useProgrammedMessenger';
import { useAppStore } from '@/store/useAppStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable, type RowActionItem } from '@/components/ui/DataTable';
import { Dialog } from '@/components/ui/Dialog';

interface MessagingTemplatesPanelProps {
  onToast: (msg: string) => void;
  canManageTemplates: boolean;
}

type SubTab = 'queue' | 'templates' | 'logs';

export function MessagingTemplatesPanel({
  onToast,
  canManageTemplates,
}: MessagingTemplatesPanelProps) {
  const [subTab, setSubTab] = useState<SubTab>('queue');

  // Estado de Cola de Envíos
  const [queueFilter, setQueueFilter] = useState<MessageQueueStatus | 'all'>('queued');
  const [cursorIndex, setCursorIndex] = useState(0);
  const [draftBody, setDraftBody] = useState('');
  const [queueInspectTarget, setQueueInspectTarget] = useState<OutboundMessageQueueItem | null>(null);

  // Estado de Plantillas
  const [channelFilter, setChannelFilter] = useState<MessageChannel | 'all'>('all');
  const [directionFilter, setDirectionFilter] = useState<MessageDirection | 'all'>('all');
  const [editTarget, setEditTarget] = useState<MessageTemplate | null>(null);
  const [previewTarget, setPreviewTarget] = useState<MessageTemplate | null>(null);
  const [testSendTarget, setTestSendTarget] = useState<MessageTemplate | null>(null);
  const bodyTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Estado de Bitácora
  const [logChannelFilter, setLogChannelFilter] = useState<MessageChannel | 'all'>('all');
  const [logInspectTarget, setLogInspectTarget] = useState<OutboundMessageLog | null>(null);

  const adminQueueMode = useAppStore((s) => s.adminQueueMode);
  const setAdminQueueMode = useAppStore((s) => s.setAdminQueueMode);
  const outboundDeliveryChannel = useAppStore((s) => s.outboundDeliveryChannel);
  const setOutboundDeliveryChannel = useAppStore((s) => s.setOutboundDeliveryChannel);

  const [botStatus, setBotStatus] = useState<BotDpanaSoftStatus | null>(null);
  const [sendingViaBot, setSendingViaBot] = useState(false);
  const [botFallbackBanner, setBotFallbackBanner] = useState<{
    recipientName: string;
    reason: string;
    targetUrl: string;
    queueItem?: OutboundMessageQueueItem;
    body?: string;
  } | null>(null);

  const {
    data: allQueueItems = [],
    error: queueError,
    refetch: refetchQueue,
  } = useMessageQueue('all', true);
  const {
    data: templates = [],
    error: templatesError,
    refetch: refetchTemplates,
  } = useMessageTemplates();
  const {
    data: logs = [],
    error: logsError,
    refetch: refetchLogs,
  } = useOutboundMessageLogs(canManageTemplates);

  const updateTemplate = useUpdateMessageTemplateMutation();
  const resetTemplate = useResetMessageTemplateMutation();
  const updateQueue = useUpdateMessageQueueMutation();
  const deleteQueue = useDeleteMessageQueueMutation();
  const {
    dispatchMessage,
    enqueueMessage,
    sendQueuedMessageNow,
    fetchBotDpanaSoftStatus,
  } = useProgrammedMessenger();

  useEffect(() => {
    void fetchBotDpanaSoftStatus().then(setBotStatus);
  }, [fetchBotDpanaSoftStatus]);

  const pendingQueueItems = useMemo(
    () => allQueueItems.filter((item) => item.status === 'queued'),
    [allQueueItems],
  );
  const sentQueueCount = useMemo(
    () => allQueueItems.filter((item) => item.status === 'sent').length,
    [allQueueItems],
  );
  const cancelledQueueCount = useMemo(
    () => allQueueItems.filter((item) => item.status === 'cancelled').length,
    [allQueueItems],
  );

  const filteredQueueItems = useMemo(() => {
    if (queueFilter === 'all') return allQueueItems;
    return allQueueItems.filter((item) => item.status === queueFilter);
  }, [allQueueItems, queueFilter]);

  const safeCursor =
    pendingQueueItems.length > 0 ? cursorIndex % pendingQueueItems.length : 0;
  const activePendingItem = pendingQueueItems[safeCursor] ?? null;

  useEffect(() => {
    setDraftBody(activePendingItem?.rendered_body ?? '');
  }, [activePendingItem?.id, activePendingItem?.rendered_body]);

  const filteredTemplates = useMemo(() => {
    return templates.filter((t) => {
      if (channelFilter !== 'all' && t.channel !== channelFilter) return false;
      if (directionFilter !== 'all' && t.direction !== directionFilter) return false;
      return true;
    });
  }, [templates, channelFilter, directionFilter]);

  const filteredLogs = useMemo(() => {
    if (logChannelFilter === 'all') return logs;
    return logs.filter((l) => l.channel === logChannelFilter);
  }, [logs, logChannelFilter]);

  const logStats = useMemo(() => {
    const total = logs.length;
    const whatsappToMerchants = logs.filter(
      (l) => l.channel === 'whatsapp' && l.direction === 'system_to_merchant',
    ).length;
    const toSystem = logs.filter(
      (l) => l.direction === 'merchant_to_system' || l.direction === 'visitor_to_system',
    ).length;
    const emails = logs.filter((l) => l.channel === 'email').length;
    const social = logs.filter((l) => l.direction === 'social_share').length;
    return { total, whatsappToMerchants, toSystem, emails, social };
  }, [logs]);

  // Formulario de edición de plantilla
  const {
    register,
    handleSubmit,
    watch,
    reset: resetEditForm,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<MessageTemplateEditValues>({
    resolver: zodResolver(messageTemplateEditSchema),
    defaultValues: {
      name: '',
      description: '',
      subject_template: '',
      body_template: '',
      default_recipient: '',
      is_active: true,
    },
  });

  const openEditModal = (tpl: MessageTemplate) => {
    setEditTarget(tpl);
    resetEditForm({
      name: tpl.name,
      description: tpl.description,
      subject_template: tpl.subject_template ?? '',
      body_template: tpl.body_template,
      default_recipient: tpl.default_recipient ?? '',
      is_active: tpl.is_active,
    });
  };

  const testSendForm = useForm<TemplateTestSendValues>({
    resolver: zodResolver(templateTestSendSchema),
    defaultValues: { whatsapp_phone: '' },
  });

  const openTestSendModal = (tpl: MessageTemplate) => {
    setTestSendTarget(tpl);
    testSendForm.reset({ whatsapp_phone: '' });
  };

  const onSubmitTestSend = async (values: TemplateTestSendValues) => {
    if (!testSendTarget) return;
    const normalizedPhone = normalizeVenezuelanPhone(values.whatsapp_phone);
    if (testSendTarget.channel === 'whatsapp') {
      await dispatchMessage({
        templateKey: testSendTarget.key,
        recipientOverride: normalizedPhone,
        recipientLabel: `Prueba (${testSendTarget.name})`,
        sourceContext: 'admin_template_test_send',
        variables: SAMPLE_TEMPLATE_PREVIEW_VARIABLES,
      });
    } else {
      const renderedText = interpolateTemplateText(
        testSendTarget.body_template,
        SAMPLE_TEMPLATE_PREVIEW_VARIABLES,
      );
      const url = buildChannelTargetUrl({
        channel: 'whatsapp',
        recipient: normalizedPhone,
        body: renderedText,
      });
      await dispatchMessage({
        templateKey: testSendTarget.key,
        recipientOverride: normalizedPhone,
        recipientLabel: `Prueba WhatsApp (${testSendTarget.name})`,
        sourceContext: 'admin_template_test_send_whatsapp',
        skipOpen: true,
        variables: SAMPLE_TEMPLATE_PREVIEW_VARIABLES,
      });
      if (typeof window !== 'undefined') {
        try {
          window.open(url, '_blank', 'noopener,noreferrer');
        } catch {
          // ignore popup blocker
        }
      }
    }
    onToast(`Prueba de "${testSendTarget.name}" enviada a +${normalizedPhone}.`);
    setTestSendTarget(null);
  };

  const watchBodyTemplate = watch('body_template');
  const watchSubjectTemplate = watch('subject_template');

  const insertVariableIntoBody = (varName: string) => {
    const token = `{{${varName}}}`;
    const el = bodyTextareaRef.current;
    const current = getValues('body_template') || '';
    if (el && typeof el.selectionStart === 'number') {
      const start = el.selectionStart;
      const end = el.selectionEnd ?? start;
      const next = `${current.slice(0, start)}${token}${current.slice(end)}`;
      setValue('body_template', next, { shouldDirty: true, shouldValidate: true });
      window.setTimeout(() => {
        el.focus();
        el.setSelectionRange(start + token.length, start + token.length);
      }, 20);
      return;
    }
    setValue('body_template', `${current}${current.endsWith(' ') || current.length === 0 ? '' : ' '}${token}`, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const onSaveTemplate = async (values: MessageTemplateEditValues) => {
    if (!editTarget) return;
    await updateTemplate.mutateAsync({
      key: editTarget.key,
      input: {
        name: values.name,
        description: values.description,
        subject_template: values.subject_template?.trim() || null,
        body_template: values.body_template,
        default_recipient: values.default_recipient?.trim() || null,
        is_active: values.is_active,
      },
    });
    onToast(`Plantilla "${values.name}" actualizada y activa en toda la plataforma.`);
    setEditTarget(null);
  };

  const handleSendNextInQueue = async (
    openWa: boolean,
    channelOverride?: OutboundDeliveryChannel,
  ) => {
    if (!activePendingItem) return;
    setBotFallbackBanner(null);
    const chosenChannel = openWa ? (channelOverride ?? outboundDeliveryChannel) : 'whatsapp_web';
    if (chosenChannel === 'botdpanasoft') setSendingViaBot(true);
    try {
      const res = await sendQueuedMessageNow(
        activePendingItem,
        draftBody,
        openWa,
        channelOverride,
      );
      if (res.deliveryChannelUsed === 'botdpanasoft') {
        if (res.botResult?.ok) {
          onToast(
            `Enviado vía Bot dPanaSoft (${res.botResult.deliveryMode === 'meta_template' ? 'Plantilla Meta' : 'Ventana 24h'}) a ${activePendingItem.recipient_name}.`,
          );
          if (typeof res.botResult.dailySentCount === 'number' && typeof res.botResult.dailyLimit === 'number') {
            setBotStatus((prev) =>
              prev
                ? {
                    ...prev,
                    dailySentCount: res.botResult!.dailySentCount!,
                    dailyLimit: res.botResult!.dailyLimit!,
                  }
                : prev,
            );
          }
          setCursorIndex(0);
        } else {
          const reason =
            res.botResult?.error || 'Bot dPanaSoft no pudo completar el envío por API.';
          setBotFallbackBanner({
            recipientName: activePendingItem.recipient_name,
            reason,
            targetUrl: res.targetUrl,
            queueItem: activePendingItem,
            body: draftBody,
          });
          onToast(reason);
        }
        return;
      }

      onToast(
        openWa
          ? `WhatsApp abierto para ${activePendingItem.recipient_name} y marcado como enviado.`
          : `${activePendingItem.recipient_name} marcado como enviado.`,
      );
      setCursorIndex(0);
    } finally {
      setSendingViaBot(false);
    }
  };

  const handleCancelQueueItem = async (item: OutboundMessageQueueItem) => {
    await updateQueue.mutateAsync({
      id: item.id,
      patch: { status: 'cancelled' },
    });
    onToast(`Envío para ${item.recipient_name} descartado de la cola.`);
  };

  const queueColumns: ColumnDef<OutboundMessageQueueItem, unknown>[] = [
    {
      accessorKey: 'recipient_name',
      header: 'Comercio / Destinatario',
      cell: ({ row }) => {
        const q = row.original;
        return (
          <div className="space-y-0.5">
            <p className="font-extrabold text-foreground">{q.recipient_name}</p>
            <p className="font-mono text-[11px] font-bold text-success">
              +{q.recipient_phone}
            </p>
            {q.sector_label && (
              <p className="text-[10px] text-muted-foreground">{q.sector_label}</p>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: 'rendered_body',
      header: 'Mensaje Preparado',
      cell: ({ row }) => (
        <p className="line-clamp-2 max-w-md text-xs text-muted-foreground">
          {row.original.rendered_body}
        </p>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Estado',
      cell: ({ row }) => {
        const st = row.original.status;
        if (st === 'queued') return <Badge variant="warning">En cola (Móvil)</Badge>;
        if (st === 'sent') return <Badge variant="verified">Enviado</Badge>;
        return <Badge variant="closed">Descartado</Badge>;
      },
    },
    {
      accessorKey: 'created_at',
      header: 'Encolado',
      cell: ({ row }) => (
        <div className="text-[11px] text-muted-foreground">
          <p>{formatCaracasShortDate(row.original.created_at)}</p>
          {row.original.sent_at && (
            <p className="font-semibold text-success">
              Env: {formatCaracasShortDate(row.original.sent_at)}
            </p>
          )}
        </div>
      ),
    },
  ];

  const queueActions: RowActionItem<OutboundMessageQueueItem>[] = [
    {
      label: 'Enviar por Bot dPanaSoft (API)',
      icon: <Bot className="h-3.5 w-3.5 text-primary" />,
      hidden: (q) => q.status !== 'queued',
      onClick: (q) => {
        setBotFallbackBanner(null);
        void sendQueuedMessageNow(q, q.rendered_body, true, 'botdpanasoft').then((res) => {
          if (res.botResult?.ok) {
            onToast(`Enviado por Bot dPanaSoft a ${q.recipient_name} y registrado en AIPosts.`);
          } else {
            const reason = res.botResult?.error || 'No se pudo enviar vía Bot dPanaSoft.';
            setBotFallbackBanner({
              recipientName: q.recipient_name,
              reason,
              targetUrl: res.targetUrl,
              queueItem: q,
              body: q.rendered_body,
            });
            onToast(reason);
          }
        });
      },
    },
    {
      label: 'Abrir WhatsApp Web (wa.me) y Marcar Enviado',
      icon: <Send className="h-3.5 w-3.5 text-success" />,
      hidden: (q) => q.status !== 'queued',
      onClick: (q) => {
        void sendQueuedMessageNow(q, q.rendered_body, true, 'whatsapp_web').then(() => {
          onToast(`WhatsApp abierto para ${q.recipient_name} y marcado enviado.`);
        });
      },
    },
    {
      label: 'Ver texto completo',
      icon: <Eye className="h-3.5 w-3.5" />,
      onClick: (q) => setQueueInspectTarget(q),
    },
    {
      label: 'Solo marcar enviado',
      icon: <CheckCircle2 className="h-3.5 w-3.5 text-primary" />,
      hidden: (q) => q.status !== 'queued',
      onClick: (q) => {
        void sendQueuedMessageNow(q, q.rendered_body, false).then(() => {
          onToast(`${q.recipient_name} marcado como enviado.`);
        });
      },
    },
    {
      label: 'Devolver a cola pendiente',
      icon: <RotateCcw className="h-3.5 w-3.5" />,
      hidden: (q) => q.status === 'queued',
      onClick: (q) => {
        void updateQueue
          .mutateAsync({ id: q.id, patch: { status: 'queued', sent_at: null } })
          .then(() => onToast(`${q.recipient_name} devuelto a la cola pendiente.`));
      },
    },
    {
      label: 'Descartar de la cola',
      icon: <XCircle className="h-3.5 w-3.5" />,
      danger: true,
      hidden: (q) => q.status !== 'queued',
      onClick: (q) => void handleCancelQueueItem(q),
    },
    {
      label: 'Eliminar registro',
      icon: <Trash2 className="h-3.5 w-3.5" />,
      danger: true,
      hidden: (q) => q.status === 'queued',
      onClick: (q) => {
        void deleteQueue
          .mutateAsync(q.id)
          .then(() => onToast(`Registro eliminado de la cola.`));
      },
    },
  ];

  const templateColumns: ColumnDef<MessageTemplate, unknown>[] = [
    {
      accessorKey: 'name',
      header: 'Plantilla Programable',
      cell: ({ row }) => {
        const t = row.original;
        return (
          <div className="max-w-sm space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-extrabold text-foreground">{t.name}</span>
              {!t.is_active && <Badge variant="closed">Pausada</Badge>}
            </div>
            <p className="text-[11px] text-muted-foreground">{t.description}</p>
            <code className="inline-block rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-primary">
              {t.key}
            </code>
          </div>
        );
      },
    },
    {
      accessorKey: 'channel',
      header: 'Canal y Flujo',
      cell: ({ row }) => {
        const t = row.original;
        return (
          <div className="space-y-1 text-xs">
            <Badge variant={t.channel === 'whatsapp' ? 'verified' : 'primary'}>
              {MESSAGE_CHANNEL_LABELS[t.channel]}
            </Badge>
            <p className="text-[11px] font-semibold text-muted-foreground">
              {MESSAGE_DIRECTION_LABELS[t.direction]}
            </p>
          </div>
        );
      },
    },
    {
      accessorKey: 'body_template',
      header: 'Contenido Actual',
      cell: ({ row }) => (
        <p className="line-clamp-3 max-w-md whitespace-pre-line text-xs text-muted-foreground">
          {row.original.body_template}
        </p>
      ),
    },
  ];

  const templateActions: RowActionItem<MessageTemplate>[] = [
    {
      label: 'Enviar prueba',
      icon: <Send className="h-3.5 w-3.5 text-success" />,
      onClick: (t) => openTestSendModal(t),
    },
    {
      label: 'Editar texto y variables',
      icon: <Edit3 className="h-3.5 w-3.5 text-primary" />,
      onClick: (t) => openEditModal(t),
    },
    {
      label: 'Vista previa con datos reales',
      icon: <Eye className="h-3.5 w-3.5" />,
      onClick: (t) => setPreviewTarget(t),
    },
    {
      label: 'Restaurar plantilla original',
      icon: <RotateCcw className="h-3.5 w-3.5 text-warning" />,
      onClick: (t) => {
        void resetTemplate.mutateAsync(t.key).then(() => {
          onToast(`Plantilla "${t.name}" restaurada a su texto original.`);
        });
      },
    },
  ];

  const logColumns: ColumnDef<OutboundMessageLog, unknown>[] = [
    {
      accessorKey: 'created_at',
      header: 'Fecha (VE) / Canal',
      cell: ({ row }) => {
        const l = row.original;
        return (
          <div className="space-y-1 text-xs">
            <span className="font-mono text-[11px] font-bold text-foreground">
              {formatCaracasShortDate(l.created_at)}
            </span>
            <div className="flex flex-wrap gap-1">
              <Badge variant={l.channel === 'whatsapp' ? 'verified' : 'primary'}>
                {MESSAGE_CHANNEL_LABELS[l.channel]}
              </Badge>
              <Badge variant="muted">{l.actor_role}</Badge>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: 'recipient_target',
      header: 'Destino / Origen',
      cell: ({ row }) => {
        const l = row.original;
        return (
          <div className="space-y-0.5 text-xs">
            <p className="font-extrabold text-foreground">
              {l.recipient_label || l.recipient_target}
            </p>
            <p className="font-mono text-[11px] text-primary">{l.recipient_target}</p>
            <p className="text-[10px] text-muted-foreground">
              {MESSAGE_DIRECTION_LABELS[l.direction]} · {l.source_context}
            </p>
          </div>
        );
      },
    },
    {
      accessorKey: 'rendered_body',
      header: 'Mensaje Intentado',
      cell: ({ row }) => (
        <div className="max-w-md space-y-0.5">
          {row.original.rendered_subject && (
            <p className="text-[11px] font-bold text-foreground">
              Asunto: {row.original.rendered_subject}
            </p>
          )}
          <p className="line-clamp-2 text-xs text-muted-foreground">
            {row.original.rendered_body}
          </p>
        </div>
      ),
    },
  ];

  const logActions: RowActionItem<OutboundMessageLog>[] = [
    {
      label: 'Inspeccionar mensaje y dispositivo',
      icon: <Eye className="h-3.5 w-3.5 text-primary" />,
      onClick: (l) => setLogInspectTarget(l),
    },
    {
      label: 'Reabrir enlace de envío',
      icon: <ExternalLink className="h-3.5 w-3.5 text-success" />,
      hidden: (l) => !l.target_url,
      onClick: (l) => {
        if (l.target_url) {
          window.open(l.target_url, '_blank', 'noopener,noreferrer');
        }
      },
    },
  ];

  return (
    <div className="space-y-5">
      {/* Cabecera del Módulo de Mensajería Programable */}
      <div className="urban-card flex flex-col justify-between gap-4 rounded-2xl bg-asphalt p-5 text-asphalt-foreground sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-extrabold tracking-wider text-primary uppercase">
            Centro de Comunicación Omnicanal · WhatsApp, Email y Redes
          </p>
          <h2 className="font-display text-2xl font-black uppercase">
            Mensajería Programable y Cola Móvil
          </h2>
          <p className="mt-1 text-xs text-asphalt-foreground/80">
            Edita las 21 plantillas del sistema, audita cada mensaje intentado desde el navegador y despacha desde tu teléfono los mensajes encolados desde la PC.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Botón Switch de Canal de Envío: Bot dPanaSoft vs WhatsApp Web */}
          <button
            type="button"
            onClick={() => {
              const next: OutboundDeliveryChannel =
                outboundDeliveryChannel === 'botdpanasoft' ? 'whatsapp_web' : 'botdpanasoft';
              setOutboundDeliveryChannel(next);
              onToast(
                next === 'botdpanasoft'
                  ? 'Canal activo: Bot dPanaSoft (Cloud API). Los envíos saldrán desde botdpanasoft y quedarán etiquetados en AIPosts como EsMasBarato.'
                  : 'Canal activo: WhatsApp Web (wa.me). Los envíos abrirán tu WhatsApp.',
              );
            }}
            className={`flex shrink-0 cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
              outboundDeliveryChannel === 'botdpanasoft'
                ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                : 'border-asphalt-foreground/20 bg-white/10 text-asphalt-foreground hover:bg-white/15'
            }`}
          >
            <Bot className="h-4 w-4 shrink-0" />
            <div>
              <span className="block font-extrabold">
                Canal: {outboundDeliveryChannel === 'botdpanasoft' ? 'Bot dPanaSoft (API)' : 'WhatsApp Web'}
              </span>
              <span className="block text-[10px] opacity-85">
                {botStatus
                  ? `${botStatus.dailySentCount}/${botStatus.dailyLimit} hoy · ${botStatus.hasMetaTemplate ? `Plantilla: ${botStatus.metaTemplateName}` : 'Ventana 24h / fallback wa.me'}`
                  : 'Toca para alternar canal de envío'}
              </span>
            </div>
          </button>

          <label className="flex shrink-0 cursor-pointer items-center gap-2.5 rounded-xl border border-asphalt-foreground/20 bg-white/10 px-3.5 py-2.5 text-xs">
            <input
              type="checkbox"
              checked={adminQueueMode}
              onChange={(e) => {
                setAdminQueueMode(e.target.checked);
                onToast(
                  e.target.checked
                    ? 'Modo PC activo: los envíos Admin irán a la Cola de Envíos para tu móvil.'
                    : 'Modo Envío Directo activo: Admin despachará al instante según el canal elegido.',
                );
              }}
              className="h-4 w-4 accent-primary"
            />
            <div>
              <span className="block font-extrabold text-asphalt-foreground">
                Modo PC (Encolar para móvil)
              </span>
              <span className="block text-[10px] text-asphalt-foreground/75">
                {adminQueueMode
                  ? 'Activo: guarda mensajes en la cola'
                  : 'Desactivado: envía directo'}
              </span>
            </div>
          </label>
        </div>
      </div>

      {/* Aviso de fallback a wa.me cuando Meta requiere plantilla fuera de 24h */}
      {botFallbackBanner && (
        <div
          role="alert"
          className="urban-card-sm flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-warning bg-warning/10 px-4 py-3 text-xs text-foreground"
        >
          <div className="space-y-0.5 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 font-black text-foreground uppercase">
              <ShieldCheck className="h-4 w-4 text-warning" />
              Bot dPanaSoft · Protección Meta 24h ({botFallbackBanner.recipientName})
            </p>
            <p className="text-muted-foreground">{botFallbackBanner.reason}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="success"
              size="sm"
              onClick={() => {
                if (botFallbackBanner.queueItem) {
                  void sendQueuedMessageNow(
                    botFallbackBanner.queueItem,
                    botFallbackBanner.body,
                    true,
                    'whatsapp_web',
                  ).then(() => {
                    onToast(`Abierto en WhatsApp Web para ${botFallbackBanner.recipientName}.`);
                    setBotFallbackBanner(null);
                  });
                } else {
                  window.open(botFallbackBanner.targetUrl, '_blank', 'noopener,noreferrer');
                  setBotFallbackBanner(null);
                }
              }}
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Abrir en WhatsApp Web (wa.me)
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setBotFallbackBanner(null)}
            >
              Cerrar
            </Button>
          </div>
        </div>
      )}

      {/* Aviso explícito si falta migración SQL o falla el API */}
      {(queueError || templatesError || logsError) && (
        <div
          role="alert"
          className="urban-card-sm flex flex-wrap items-center justify-between gap-3 rounded-2xl border-accent-flash bg-accent-flash/10 px-4 py-3 text-xs text-foreground"
        >
          <div className="space-y-0.5">
            <p className="font-black text-accent-flash uppercase">
              Error al cargar datos reales de mensajería desde PostgreSQL
            </p>
            <p className="font-mono text-[11px] text-muted-foreground">
              {(templatesError || queueError || logsError)?.message}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Si ves <code>relation &quot;public.message_templates&quot; does not exist</code>, debes ejecutar la migración{' '}
              <code>20261202154346_programmable_messaging_templates_and_logs.sql</code> en el servidor PostgreSQL Linveo.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              void refetchQueue();
              void refetchTemplates();
              if (canManageTemplates) void refetchLogs();
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reintentar
          </Button>
        </div>
      )}

      {/* Sub-pestañas del Módulo */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubTab('queue')}
          className={`urban-btn inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl px-4 text-xs font-extrabold ${
            subTab === 'queue'
              ? 'bg-primary text-primary-foreground'
              : 'bg-card text-foreground hover:bg-muted'
          }`}
        >
          <Smartphone className="h-4 w-4" />
          <span>Cola de Envíos Móvil ({pendingQueueItems.length})</span>
        </button>

        {canManageTemplates && (
          <>
            <button
              type="button"
              onClick={() => setSubTab('templates')}
              className={`urban-btn inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl px-4 text-xs font-extrabold ${
                subTab === 'templates'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-card text-foreground hover:bg-muted'
              }`}
            >
              <MessageSquareText className="h-4 w-4" />
              <span>Plantillas Programables ({templates.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setSubTab('logs')}
              className={`urban-btn inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl px-4 text-xs font-extrabold ${
                subTab === 'logs'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-card text-foreground hover:bg-muted'
              }`}
            >
              <History className="h-4 w-4" />
              <span>Bitácora del Navegador ({logs.length})</span>
            </button>
          </>
        )}
      </div>

      {/* SUB-TAB 1: COLA DE ENVÍOS MÓVIL (UNO POR UNO) */}
      {subTab === 'queue' && (
        <div className="space-y-5">
          {/* KPIs rápidos de Cola */}
          <div className="grid grid-cols-3 gap-3">
            <div className="urban-card-sm rounded-2xl p-3.5">
              <span className="text-[10px] font-bold text-muted-foreground uppercase">
                Pendientes por enviar
              </span>
              <strong className="mt-1 block font-mono text-2xl font-black text-warning">
                {pendingQueueItems.length}
              </strong>
            </div>
            <div className="urban-card-sm rounded-2xl p-3.5">
              <span className="text-[10px] font-bold text-muted-foreground uppercase">
                Enviados desde móvil
              </span>
              <strong className="mt-1 block font-mono text-2xl font-black text-success">
                {sentQueueCount}
              </strong>
            </div>
            <div className="urban-card-sm rounded-2xl p-3.5">
              <span className="text-[10px] font-bold text-muted-foreground uppercase">
                Descartados
              </span>
              <strong className="mt-1 block font-mono text-2xl font-black text-muted-foreground">
                {cancelledQueueCount}
              </strong>
            </div>
          </div>

          {/* Despachador Móvil Paso a Paso (Uno por Uno) */}
          {activePendingItem ? (
            <div className="urban-card space-y-4 rounded-2xl border-2 border-primary bg-card p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-subtle pb-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="primary">
                      Despacho 1 a 1 · Mensaje {safeCursor + 1} de {pendingQueueItems.length}
                    </Badge>
                    {activePendingItem.sector_label && (
                      <Badge variant="muted">{activePendingItem.sector_label}</Badge>
                    )}
                  </div>
                  <h3 className="font-display text-2xl font-black text-foreground uppercase">
                    {activePendingItem.recipient_name}
                  </h3>
                  <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-success">
                    <Phone className="h-3.5 w-3.5" />+{activePendingItem.recipient_phone}
                  </p>
                </div>

                <div className="text-right text-[11px] text-muted-foreground">
                  <p className="inline-flex items-center gap-1 font-semibold">
                    <Clock className="h-3 w-3" />
                    {formatCaracasShortDate(activePendingItem.created_at)}
                  </p>
                  <p className="font-mono text-[10px]">{activePendingItem.template_key}</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-extrabold text-foreground uppercase">
                  Mensaje listo para WhatsApp (puedes ajustarlo antes de enviar)
                </label>
                <textarea
                  value={draftBody}
                  onChange={(e) => setDraftBody(e.target.value)}
                  rows={7}
                  className="w-full rounded-xl border-2 border-border bg-background-elevated p-3 text-xs leading-relaxed text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  disabled={sendingViaBot}
                  className="flex-1 sm:flex-none"
                  onClick={() => void handleSendNextInQueue(true, 'botdpanasoft')}
                >
                  <Bot className="h-4 w-4" />
                  {sendingViaBot ? 'Enviando vía Bot...' : 'Enviar por Bot dPanaSoft (API)'}
                </Button>

                <Button
                  type="button"
                  variant="success"
                  size="lg"
                  className="flex-1 sm:flex-none"
                  onClick={() => void handleSendNextInQueue(true, 'whatsapp_web')}
                >
                  <Send className="h-4 w-4" />
                  Abrir WhatsApp y Marcar Enviado ✓
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={() => void handleSendNextInQueue(false)}
                >
                  <Check className="h-4 w-4 text-primary" />
                  Solo marcar enviado
                </Button>

                {pendingQueueItems.length > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    onClick={() => setCursorIndex((prev) => prev + 1)}
                  >
                    <SkipForward className="h-4 w-4" />
                    Saltar al siguiente
                  </Button>
                )}

                <Button
                  type="button"
                  variant="ghost"
                  size="md"
                  onClick={() => void handleCancelQueueItem(activePendingItem)}
                  className="text-accent-flash hover:bg-accent-flash/10"
                >
                  <XCircle className="h-4 w-4" />
                  Descartar
                </Button>
              </div>
            </div>
          ) : (
            <div className="urban-card-sm rounded-2xl p-6 text-center">
              <ListChecks className="mx-auto h-8 w-8 text-success" />
              <p className="mt-2 text-sm font-extrabold text-foreground">
                ¡Cola al día! No hay mensajes pendientes por enviar.
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Cuando apruebes comercios en el escáner, rotes un PIN o registres prospectos desde la PC con Modo PC activo, aparecerán aquí listos para despachar uno por uno desde tu teléfono.
              </p>
            </div>
          )}

          {/* Historial / Listado Completo de Cola */}
          <DataTable
            data={filteredQueueItems}
            columns={queueColumns}
            actions={queueActions}
            searchPlaceholder="Buscar por comercio, teléfono o texto..."
            emptyMessage="No hay mensajes en este filtro de cola."
            filterSlot={
              <div className="flex flex-wrap gap-1.5">
                {(['queued', 'sent', 'cancelled', 'all'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setQueueFilter(st)}
                    className={`h-8 cursor-pointer rounded-lg border px-2.5 text-xs font-bold ${
                      queueFilter === st
                        ? 'border-border bg-asphalt text-asphalt-foreground'
                        : 'border-border-subtle bg-card text-foreground'
                    }`}
                  >
                    {st === 'queued'
                      ? `Pendientes (${pendingQueueItems.length})`
                      : st === 'sent'
                        ? `Enviados (${sentQueueCount})`
                        : st === 'cancelled'
                          ? `Descartados (${cancelledQueueCount})`
                          : `Todos (${allQueueItems.length})`}
                  </button>
                ))}
              </div>
            }
          />
        </div>
      )}

      {/* SUB-TAB 2: PLANTILLAS EDITABLES (21) */}
      {subTab === 'templates' && canManageTemplates && (
        <DataTable
          data={filteredTemplates}
          columns={templateColumns}
          actions={templateActions}
          searchPlaceholder="Buscar plantilla por nombre, clave o palabra..."
          filterSlot={
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filtrar por canal"
                value={channelFilter}
                onChange={(e) => setChannelFilter(e.target.value as MessageChannel | 'all')}
                className="h-9 rounded-xl border border-border-subtle bg-card px-2.5 text-xs font-bold text-foreground"
              >
                <option value="all">Todos los canales</option>
                {Object.entries(MESSAGE_CHANNEL_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filtrar por flujo"
                value={directionFilter}
                onChange={(e) => setDirectionFilter(e.target.value as MessageDirection | 'all')}
                className="h-9 rounded-xl border border-border-subtle bg-card px-2.5 text-xs font-bold text-foreground"
              >
                <option value="all">Todos los flujos</option>
                {Object.entries(MESSAGE_DIRECTION_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          }
        />
      )}

      {/* SUB-TAB 3: BITÁCORA COMPLETA DE MENSAJERÍA DEL NAVEGADOR */}
      {subTab === 'logs' && canManageTemplates && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="urban-card-sm rounded-2xl p-3">
              <span className="text-[10px] font-bold text-muted-foreground uppercase">
                Total navegador
              </span>
              <strong className="mt-1 block font-mono text-2xl font-black text-foreground">
                {logStats.total}
              </strong>
            </div>
            <div className="urban-card-sm rounded-2xl p-3">
              <span className="text-[10px] font-bold text-muted-foreground uppercase">
                WA a Comercios
              </span>
              <strong className="mt-1 block font-mono text-2xl font-black text-success">
                {logStats.whatsappToMerchants}
              </strong>
            </div>
            <div className="urban-card-sm rounded-2xl p-3">
              <span className="text-[10px] font-bold text-muted-foreground uppercase">
                WA hacia Sistema
              </span>
              <strong className="mt-1 block font-mono text-2xl font-black text-primary">
                {logStats.toSystem}
              </strong>
            </div>
            <div className="urban-card-sm rounded-2xl p-3">
              <span className="text-[10px] font-bold text-muted-foreground uppercase">
                Emails (mailto:)
              </span>
              <strong className="mt-1 block font-mono text-2xl font-black text-foreground">
                {logStats.emails}
              </strong>
            </div>
            <div className="urban-card-sm rounded-2xl p-3">
              <span className="text-[10px] font-bold text-muted-foreground uppercase">
                Compartidos / RRSS
              </span>
              <strong className="mt-1 block font-mono text-2xl font-black text-accent-flash">
                {logStats.social}
              </strong>
            </div>
          </div>

          <DataTable
            data={filteredLogs}
            columns={logColumns}
            actions={logActions}
            searchPlaceholder="Buscar por teléfono, comercio, mensaje, contexto o device_id..."
            emptyMessage="Aún no se han registrado intentos de envío desde el navegador en esta sesión."
            filterSlot={
              <select
                aria-label="Filtrar bitácora por canal"
                value={logChannelFilter}
                onChange={(e) => setLogChannelFilter(e.target.value as MessageChannel | 'all')}
                className="h-9 rounded-xl border border-border-subtle bg-card px-2.5 text-xs font-bold text-foreground"
              >
                <option value="all">Todos los canales</option>
                {Object.entries(MESSAGE_CHANNEL_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            }
          />
        </div>
      )}

      {/* MODAL DE EDICIÓN DE PLANTILLA PROGRAMABLE */}
      <Dialog
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={editTarget ? `Editar: ${editTarget.name}` : 'Editar Plantilla'}
        subtitle={
          editTarget
            ? `${MESSAGE_CHANNEL_LABELS[editTarget.channel]} · ${MESSAGE_DIRECTION_LABELS[editTarget.direction]} (${editTarget.key})`
            : undefined
        }
        maxWidthClass="max-w-3xl"
      >
        {editTarget && (
          <form onSubmit={handleSubmit(onSaveTemplate)} className="space-y-4" noValidate>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-foreground uppercase">
                  Nombre descriptivo
                </label>
                <input
                  {...register('name')}
                  className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs font-bold text-foreground focus:border-primary focus:outline-none"
                />
                {errors.name && (
                  <p className="mt-1 text-xs font-semibold text-accent-flash">
                    {errors.name.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-foreground uppercase">
                  Destino por defecto (opcional)
                </label>
                <input
                  {...register('default_recipient')}
                  placeholder={
                    editTarget.channel === 'email'
                      ? 'ventas@esmasbarato.com'
                      : 'Ej. 584147462136 (vacío = teléfono dinámico)'
                  }
                  className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-foreground uppercase">
                Descripción operativa
              </label>
              <input
                {...register('description')}
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
              />
            </div>

            {editTarget.channel === 'email' && (
              <div>
                <label className="mb-1 block text-xs font-bold text-foreground uppercase">
                  Asunto del correo (Email)
                </label>
                <input
                  {...register('subject_template')}
                  className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                />
              </div>
            )}

            {/* Chips de Variables Disponibles */}
            <div className="space-y-1.5 rounded-xl border border-border-subtle bg-muted/40 p-3">
              <p className="text-[11px] font-extrabold text-foreground uppercase">
                Variables dinámicas (haz clic para insertar en el mensaje):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {editTarget.available_variables.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => insertVariableIntoBody(v)}
                    title={MESSAGE_VARIABLE_DESCRIPTIONS[v] || v}
                    className="cursor-pointer rounded-lg border border-primary/40 bg-card px-2 py-1 font-mono text-[11px] font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                  >
                    {`{{${v}}}`}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-foreground uppercase">
                  Texto / Cuerpo del Mensaje (admite emoticones)
                </label>
                {(() => {
                  const bodyReg = register('body_template');
                  return (
                    <textarea
                      {...bodyReg}
                      ref={(el) => {
                        bodyReg.ref(el);
                        bodyTextareaRef.current = el;
                      }}
                      rows={11}
                      className="w-full rounded-xl border-2 border-border bg-card p-3 text-xs leading-relaxed text-foreground focus:border-primary focus:outline-none"
                    />
                  );
                })()}
                {errors.body_template && (
                  <p className="mt-1 text-xs font-semibold text-accent-flash">
                    {errors.body_template.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-bold text-success uppercase">
                  Vista previa en vivo (datos de ejemplo)
                </span>
                <div className="h-[234px] overflow-y-auto rounded-xl border-2 border-success/40 bg-success/5 p-3 text-xs leading-relaxed whitespace-pre-wrap text-foreground">
                  {editTarget.channel === 'email' && watchSubjectTemplate && (
                    <p className="mb-2 border-b border-border-subtle pb-1.5 font-bold">
                      Asunto:{' '}
                      {interpolateTemplateText(
                        watchSubjectTemplate,
                        SAMPLE_TEMPLATE_PREVIEW_VARIABLES,
                      )}
                    </p>
                  )}
                  {interpolateTemplateText(
                    watchBodyTemplate || '',
                    SAMPLE_TEMPLATE_PREVIEW_VARIABLES,
                  )}
                </div>
              </div>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-foreground">
              <input
                type="checkbox"
                {...register('is_active')}
                className="h-4 w-4 accent-primary"
              />
              Plantilla activa en el sistema
            </label>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  void resetTemplate.mutateAsync(editTarget.key).then((restored) => {
                    resetEditForm({
                      name: restored.name,
                      description: restored.description,
                      subject_template: restored.subject_template ?? '',
                      body_template: restored.body_template,
                      default_recipient: restored.default_recipient ?? '',
                      is_active: restored.is_active,
                    });
                    onToast('Restaurado a la plantilla de fábrica (recuerda verificar).');
                  });
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restaurar original
              </Button>

              <div className="flex items-center gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setEditTarget(null)}>
                  Cancelar
                </Button>
                <Button type="submit" variant="primary" size="md" disabled={isSubmitting}>
                  {isSubmitting ? 'Guardando...' : 'Guardar cambios'}
                </Button>
              </div>
            </div>
          </form>
        )}
      </Dialog>

      {/* MODAL VISTA PREVIA RÁPIDA */}
      <Dialog
        open={Boolean(previewTarget)}
        onClose={() => setPreviewTarget(null)}
        title={previewTarget?.name ?? 'Vista Previa'}
        subtitle="Simulación con comercio de ejemplo en Catia / Venezuela"
      >
        {previewTarget && (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap gap-2">
              <Badge variant="primary">{MESSAGE_CHANNEL_LABELS[previewTarget.channel]}</Badge>
              <Badge variant="muted">{MESSAGE_DIRECTION_LABELS[previewTarget.direction]}</Badge>
            </div>
            {previewTarget.subject_template && (
              <div className="rounded-xl border border-border-subtle bg-muted/50 p-2.5 font-bold">
                Asunto:{' '}
                {interpolateTemplateText(
                  previewTarget.subject_template,
                  SAMPLE_TEMPLATE_PREVIEW_VARIABLES,
                )}
              </div>
            )}
            <div className="max-h-96 overflow-y-auto rounded-xl border-2 border-success/40 bg-success/5 p-3.5 leading-relaxed whitespace-pre-wrap text-foreground">
              {interpolateTemplateText(
                previewTarget.body_template,
                SAMPLE_TEMPLATE_PREVIEW_VARIABLES,
              )}
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setPreviewTarget(null)}>
                Cerrar
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  const target = previewTarget;
                  setPreviewTarget(null);
                  openEditModal(target);
                }}
              >
                <Edit3 className="h-3.5 w-3.5" />
                Editar plantilla
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* MODAL ENVIAR PRUEBA DE PLANTILLA */}
      <Dialog
        open={Boolean(testSendTarget)}
        onClose={() => setTestSendTarget(null)}
        title={testSendTarget ? `Enviar prueba: ${testSendTarget.name}` : 'Enviar prueba'}
        subtitle="Indica únicamente el número de teléfono WhatsApp para enviar una prueba con datos de ejemplo."
      >
        {testSendTarget && (
          <form
            onSubmit={testSendForm.handleSubmit(onSubmitTestSend)}
            className="space-y-4"
            noValidate
          >
            <div>
              <label className="mb-1 block text-xs font-bold text-foreground uppercase">
                Número de teléfono WhatsApp *
              </label>
              <input
                {...testSendForm.register('whatsapp_phone')}
                placeholder="Ej. 0414-1234567"
                autoFocus
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 font-mono text-sm text-foreground focus:border-primary focus:outline-none"
              />
              {testSendForm.formState.errors.whatsapp_phone && (
                <p className="mt-1 text-xs font-semibold text-accent-flash">
                  {testSendForm.formState.errors.whatsapp_phone.message}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <span className="block text-[11px] font-bold text-muted-foreground uppercase">
                Vista previa del mensaje de prueba:
              </span>
              <div className="max-h-56 overflow-y-auto rounded-xl border border-border-subtle bg-background-elevated p-3 text-xs whitespace-pre-wrap text-foreground">
                {interpolateTemplateText(
                  testSendTarget.body_template,
                  SAMPLE_TEMPLATE_PREVIEW_VARIABLES,
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setTestSendTarget(null)}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  void testSendForm.trigger('whatsapp_phone').then(async (valid) => {
                    if (!valid || !testSendTarget) return;
                    const phone = normalizeVenezuelanPhone(
                      testSendForm.getValues('whatsapp_phone'),
                    );
                    await enqueueMessage({
                      templateKey: testSendTarget.key,
                      recipientPhone: phone,
                      recipientName: `Prueba (${testSendTarget.name})`,
                      sourceContext: 'admin_template_test_queue',
                      variables: SAMPLE_TEMPLATE_PREVIEW_VARIABLES,
                    });
                    onToast(`Prueba de "${testSendTarget.name}" puesta en Cola Móvil para +${phone}.`);
                    setTestSendTarget(null);
                  });
                }}
              >
                <Smartphone className="h-3.5 w-3.5 text-warning" />
                Poner en cola
              </Button>
              <Button
                type="submit"
                variant="success"
                size="md"
                disabled={testSendForm.formState.isSubmitting}
              >
                <Send className="h-3.5 w-3.5" />
                {testSendForm.formState.isSubmitting ? 'Enviando...' : 'Enviar prueba'}
              </Button>
            </div>
          </form>
        )}
      </Dialog>

      {/* MODAL INSPECCIÓN DE COLA / BITÁCORA */}
      <Dialog
        open={Boolean(logInspectTarget || queueInspectTarget)}
        onClose={() => {
          setLogInspectTarget(null);
          setQueueInspectTarget(null);
        }}
        title={
          queueInspectTarget
            ? `Cola Móvil: ${queueInspectTarget.recipient_name}`
            : `Registro de Navegador: ${logInspectTarget?.recipient_label || logInspectTarget?.recipient_target || ''}`
        }
      >
        {queueInspectTarget && (
          <div className="space-y-3 text-xs">
            <p className="font-mono font-bold text-success">
              WhatsApp: +{queueInspectTarget.recipient_phone}
            </p>
            <div className="max-h-80 overflow-y-auto rounded-xl border border-border-subtle bg-background-elevated p-3 whitespace-pre-wrap text-foreground">
              {queueInspectTarget.rendered_body}
            </div>
          </div>
        )}
        {logInspectTarget && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-border-subtle bg-muted/40 p-3">
              <div>
                <span className="text-[10px] font-bold text-muted-foreground uppercase">Canal</span>
                <p className="font-bold">{MESSAGE_CHANNEL_LABELS[logInspectTarget.channel]}</p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-muted-foreground uppercase">Rol / Dispositivo</span>
                <p className="font-mono font-bold">
                  {logInspectTarget.actor_role} · {logInspectTarget.device_id}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-muted-foreground uppercase">Destino</span>
                <p className="font-mono font-bold text-primary">
                  {logInspectTarget.recipient_target}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-muted-foreground uppercase">Origen UI</span>
                <p className="font-mono">{logInspectTarget.source_context}</p>
              </div>
            </div>
            {logInspectTarget.rendered_subject && (
              <p className="font-bold text-foreground">
                Asunto: {logInspectTarget.rendered_subject}
              </p>
            )}
            <div className="max-h-80 overflow-y-auto rounded-xl border border-border-subtle bg-background-elevated p-3 whitespace-pre-wrap text-foreground">
              {logInspectTarget.rendered_body}
            </div>
            {logInspectTarget.target_url && (
              <div className="flex justify-end">
                <a
                  href={logInspectTarget.target_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="urban-btn inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-bold text-primary-foreground"
                >
                  {logInspectTarget.channel === 'email' ? (
                    <Mail className="h-3.5 w-3.5" />
                  ) : (
                    <Share2 className="h-3.5 w-3.5" />
                  )}
                  Abrir enlace destino
                </a>
              </div>
            )}
          </div>
        )}
      </Dialog>
    </div>
  );
}
