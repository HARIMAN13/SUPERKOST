import type { SupabaseClient } from "@supabase/supabase-js";

export type KosType = "Putra" | "Putri" | "Campur";
export type BillingCycle = "monthly" | "quarterly" | "yearly";

export interface OnboardingPayload {
  propertyName: string;
  kosType?: KosType;
  city: string;
  address?: string;
  totalRooms: number;
  billingCycle?: BillingCycle;
  businessDescription?: string;
  defaultPrice?: number;
  defaultDeposit?: number;
  bankName?: string;
  bankAccount?: string;
  bankHolder?: string;
}

export interface ProvisionResult {
  ok: boolean;
  property?: { id: string; slug: string; name: string; area: string };
  error?: string;
}

export async function provisionOwnerProperty(
  client: SupabaseClient,
  userId: string,
  raw: OnboardingPayload,
): Promise<ProvisionResult> {
  const name = raw.propertyName.trim();
  const city = raw.city.trim() || "Surabaya";
  const address = (raw.address || "").trim();
  const kosType: KosType =
    raw.kosType === "Putra" || raw.kosType === "Putri" ? raw.kosType : "Campur";
  const billingCycle: BillingCycle =
    raw.billingCycle === "quarterly" || raw.billingCycle === "yearly"
      ? raw.billingCycle
      : "monthly";
  const businessDescription = (raw.businessDescription || "").trim();
  const totalRooms = Math.min(200, Math.max(1, Number(raw.totalRooms) || 10));
  const defaultPrice = Math.max(100_000, Number(raw.defaultPrice) || 1_200_000);
  const defaultDeposit = Math.max(0, Number(raw.defaultDeposit ?? 1_000_000));
  const bankAccounts =
    raw.bankName && raw.bankAccount
      ? [
          {
            bank: raw.bankName.trim(),
            account: raw.bankAccount.trim(),
            holder: (raw.bankHolder || name).trim(),
          },
        ]
      : [];

  if (!name) {
    return { ok: false, error: "Nama rumah kos wajib diisi." };
  }

  const baseSlug =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || `kost-${Date.now().toString(36)}`;

  let createdProp: { id: string; slug: string } | null = null;
  let lastError: string | null = null;

  for (const candidateSlug of [
    baseSlug,
    `${baseSlug}-${Date.now().toString(36).slice(-4)}`,
  ]) {
    const fullInsert = {
      slug: candidateSlug,
      name,
      area: city,
      owner_id: userId,
      default_deposit: defaultDeposit,
      kos_type: kosType,
      address: address || city,
      billing_cycle: billingCycle,
      business_description: businessDescription,
      bank_accounts: bankAccounts,
    };

    let { data: propData, error: propError } = await client
      .from("properties")
      .insert(fullInsert)
      .select("id, slug")
      .single();

    // Graceful fallback if optional onboarding columns migration hasn't been applied yet
    if (
      propError &&
      /column .* (does not exist|schema cache)/i.test(propError.message || "")
    ) {
      const retry = await client
        .from("properties")
        .insert({
          slug: candidateSlug,
          name,
          area: city,
          owner_id: userId,
          default_deposit: defaultDeposit,
        })
        .select("id, slug")
        .single();
      propData = retry.data;
      propError = retry.error;
    }

    if (!propError && propData) {
      createdProp = propData;
      lastError = null;
      break;
    }

    lastError = propError?.message || "Gagal menyimpan properti kos.";
    if (propError?.code !== "23505") break;
  }

  if (lastError || !createdProp) {
    return { ok: false, error: lastError || "Properti baru gagal dibuat." };
  }

  const { error: memberErr } = await client.from("property_members").insert({
    property_id: createdProp.id,
    user_id: userId,
    role: "owner",
  });
  if (memberErr) {
    return { ok: false, error: `Gagal menautkan pemilik ke properti: ${memberErr.message}` };
  }

  const roomsToInsert = Array.from({ length: totalRooms }, (_, i) => {
    const floor = Math.floor(i / 10) + 1;
    const roomNo = floor * 100 + (i % 10) + 1;
    const isDeluxe = i % 7 === 0;
    return {
      property_id: createdProp!.id,
      room_no: roomNo,
      floor,
      type: isDeluxe ? "Deluxe" : "Standard",
      price: isDeluxe ? defaultPrice + 300_000 : defaultPrice,
      is_vip: isDeluxe,
      current_status: "vacant",
    };
  });

  const { data: createdRooms, error: roomErr } = await client
    .from("rooms")
    .insert(roomsToInsert)
    .select("id, room_no, floor");
  if (roomErr) {
    return { ok: false, error: `Properti dibuat, tetapi gagal membuat kamar: ${roomErr.message}` };
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  if (createdRooms && createdRooms.length > 0) {
    const brands = ["Daikin", "Panasonic", "Sharp", "LG", "Gree"];
    const { error: acErr } = await client.from("ac_units").insert(
      createdRooms.map((r) => ({
        property_id: createdProp!.id,
        room_id: r.id,
        brand: brands[r.room_no % brands.length],
        pk: r.floor === 1 ? "3/4 PK" : "1/2 PK",
        last_service_date: todayIso,
      })),
    );
    if (acErr) {
      return { ok: false, error: `Kamar dibuat, tetapi gagal setup unit AC: ${acErr.message}` };
    }
  }

  const bankLabel =
    bankAccounts.length > 0
      ? `${bankAccounts[0].bank} ${bankAccounts[0].account} a.n. ${bankAccounts[0].holder}`
      : "{rekening_bank}";

  const { error: waErr } = await client.from("wa_rules").insert([
    {
      property_id: createdProp.id,
      id: "h3",
      rule_name: "Pengingat H-3 Jatuh Tempo",
      scheduled_time: "08:00",
      is_active: true,
      template_tag: "Template H-3",
      template_body: `Halo Kak {nama_penghuni}, tagihan sewa kamar {nomor_kamar} sebesar Rp{nominal_tagihan} jatuh tempo pada {tanggal_jatuh_tempo}. Mohon transfer ke ${bankLabel}.`,
    },
    {
      property_id: createdProp.id,
      id: "h0",
      rule_name: "Pengingat Hari H Jatuh Tempo",
      scheduled_time: "09:00",
      is_active: true,
      template_tag: "Template Hari H",
      template_body: `Halo Kak {nama_penghuni}, hari ini ({tanggal_jatuh_tempo}) jatuh tempo sewa kamar {nomor_kamar} Rp{nominal_tagihan}. Transfer ke ${bankLabel}.`,
    },
    {
      property_id: createdProp.id,
      id: "late",
      rule_name: "Peringatan Tunggakan H+1",
      scheduled_time: "10:00",
      is_active: true,
      template_tag: "Template Tunggakan",
      template_body:
        "Halo Kak {nama_penghuni}, tagihan kamar {nomor_kamar} Rp{nominal_tagihan} melewati jatuh tempo {tanggal_jatuh_tempo}.",
    },
    {
      property_id: createdProp.id,
      id: "receipt",
      rule_name: "Kuitansi Pembayaran Lunas",
      scheduled_time: null,
      is_active: true,
      template_tag: "Kuitansi Lunas Digital",
      template_body:
        "Terima kasih Kak {nama_penghuni}! Pembayaran sewa kamar {nomor_kamar} sebesar Rp{nominal_tagihan} telah kami terima.",
    },
  ]);
  if (waErr) {
    return { ok: false, error: `Gagal menyiapkan template WA awal: ${waErr.message}` };
  }

  const { error: vendErr } = await client.from("vendors").insert([
    {
      property_id: createdProp.id,
      name: "CV Sejuk Abadi",
      specialty: "Servis AC & Cuci Unit",
      phone: "081234567801",
      categories: ["AC"],
      tags: ["AC", "Cuci Rutin"],
    },
    {
      property_id: createdProp.id,
      name: "Pak Slamet Ledeng",
      specialty: "Pompa Air & Pipa",
      phone: "081234567802",
      categories: ["Pompa Air & Ledeng"],
      tags: ["Ledeng", "Toren"],
    },
    {
      property_id: createdProp.id,
      name: "Toko Listrik Terang Jaya",
      specialty: "Instalasi & Token",
      phone: "081234567803",
      categories: ["Listrik"],
      tags: ["Listrik", "Kabel"],
    },
  ]);
  if (vendErr) {
    return { ok: false, error: `Gagal menyiapkan direktori vendor: ${vendErr.message}` };
  }

  // Record onboarding metadata cleanly in user_metadata if supported
  try {
    await client.auth.updateUser({
      data: { onboarding_completed: true },
    });
  } catch {
    // Non-fatal
  }

  return {
    ok: true,
    property: {
      id: createdProp.id,
      slug: createdProp.slug,
      name,
      area: city,
    },
  };
}
