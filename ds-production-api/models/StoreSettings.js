const mongoose = require("mongoose");

const storeSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: "store",
      immutable: true,
      unique: true,
    },
    heroEyebrow: {
      type: String,
      default: "Bienvenue dans l’univers DS PRODUCTION",
      trim: true,
      maxlength: 120,
    },
    heroTitleLine: {
      type: String,
      default: "Faites-vous",
      trim: true,
      maxlength: 60,
    },
    heroTitleEmphasis: {
      type: String,
      default: "plaisir.",
      trim: true,
      maxlength: 60,
    },
    heroDescription: {
      type: String,
      default:
        "Découvrez une sélection de produits choisis avec soin. Une pièce vous plaît ? Commandez-la directement auprès de la boutique.",
      trim: true,
      maxlength: 500,
    },
    heroPrimaryLabel: {
      type: String,
      default: "Explorer la boutique",
      trim: true,
      maxlength: 60,
    },
    heroSecondaryLabel: {
      type: String,
      default: "Comment ça marche ?",
      trim: true,
      maxlength: 60,
    },
    heroNote: {
      type: String,
      default: "Commande simple, échange direct avec la patronne",
      trim: true,
      maxlength: 160,
    },
    whatsappPhone: {
      type: String,
      default: "",
      trim: true,
      maxlength: 32,
      validate: {
        validator(value) {
          const digits = value.replace(/\D/g, "");
          return !value || (digits.length >= 8 && digits.length <= 15);
        },
        message: "Le numéro WhatsApp doit contenir entre 8 et 15 chiffres.",
      },
    },
    whatsappMessage: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1000,
    },
    instagram: { type: String, default: "", trim: true, maxlength: 250 },
    tiktok: { type: String, default: "", trim: true, maxlength: 250 },
    facebook: { type: String, default: "", trim: true, maxlength: 250 },
    address: { type: String, default: "", trim: true, maxlength: 240 },
    serviceHours: { type: String, default: "", trim: true, maxlength: 160 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("StoreSettings", storeSettingsSchema);
