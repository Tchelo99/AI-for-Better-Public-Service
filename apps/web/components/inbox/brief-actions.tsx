"use client";

import { useActionState, useState } from "react";
import {
  acceptBriefAction,
  declineBriefAction,
  type ActionState,
} from "@/app/(pro)/inbox/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import type { DeclineReason } from "@/lib/brief";
import { t } from "@/lib/i18n";

const REASONS: DeclineReason["code"][] = ["out_of_scope", "unavailable", "other"];

/** Accept / decline buttons for a new brief (FR-8, FR-9). */
export function BriefActions({ briefId }: { briefId: string }) {
  const [acceptState, accept, accepting] = useActionState<ActionState, FormData>(
    acceptBriefAction,
    {},
  );
  const [declineState, decline, declining] = useActionState<ActionState, FormData>(
    declineBriefAction,
    {},
  );
  const [code, setCode] = useState<DeclineReason["code"]>("out_of_scope");
  const error = acceptState.error ?? declineState.error;

  return (
    <div className="flex w-full items-center gap-2">
      {error ? (
        <p role="alert" className="mr-auto text-sm text-destructive">
          {t.inbox.errors[error]}
        </p>
      ) : null}

      <Dialog>
        <DialogTrigger asChild>
          <Button variant="outline" className="ml-auto" disabled={accepting}>
            {t.inbox.decline}
          </Button>
        </DialogTrigger>
        <DialogContent>
          <form action={decline} className="flex flex-col gap-5">
            <input type="hidden" name="briefId" value={briefId} />
            <DialogHeader>
              <DialogTitle>{t.inbox.declineDialog.title}</DialogTitle>
              <DialogDescription>{t.inbox.declineDialog.description}</DialogDescription>
            </DialogHeader>
            <RadioGroup
              name="code"
              value={code}
              onValueChange={(v) => setCode(v as DeclineReason["code"])}
              aria-label={t.inbox.declineDialog.reasonLabel}
            >
              {REASONS.map((r) => (
                <div key={r} className="flex items-center gap-2">
                  <RadioGroupItem value={r} id={`reason-${r}`} />
                  <Label htmlFor={`reason-${r}`} className="font-normal">
                    {t.inbox.declineReasons[r]}
                  </Label>
                </div>
              ))}
            </RadioGroup>
            <div className="flex flex-col gap-2">
              <Label htmlFor="decline-note">
                {code === "other"
                  ? t.inbox.declineDialog.noteRequired
                  : t.inbox.declineDialog.noteOptional}
              </Label>
              <Textarea
                id="decline-note"
                name="note"
                rows={3}
                required={code === "other"}
                maxLength={500}
              />
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="ghost">
                  {t.inbox.declineDialog.cancel}
                </Button>
              </DialogClose>
              <Button type="submit" variant="destructive" disabled={declining}>
                {declining ? t.inbox.pending : t.inbox.declineDialog.confirm}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <form action={accept}>
        <input type="hidden" name="briefId" value={briefId} />
        <Button type="submit" disabled={accepting || declining}>
          {accepting ? t.inbox.pending : t.inbox.accept}
        </Button>
      </form>
    </div>
  );
}
