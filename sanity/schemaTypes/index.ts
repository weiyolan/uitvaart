import type { SchemaTypeDefinition } from "sanity";

import { seoType } from "./objects/seoType";
import { filmFigureType } from "./objects/filmFigureType";
import { processStepType } from "./objects/processStepType";
import { localizedItemType, localizedParagraphType } from "./objects/localizedItems";
import { formStepType } from "./objects/formStepType";
import { photoType } from "./objects/photoType";
import { siteSettingsType } from "./documents/siteSettingsType";
import { homePageType } from "./documents/homePageType";
import { mailSettingsType } from "./documents/mailSettingsType";
import { contactMessageType } from "./documents/contactMessageType";
import { serviceType } from "./documents/serviceType";
import { entryPageType } from "./documents/entryPageType";
import { corporatePageType } from "./documents/corporatePageType";
import { corporateCaseType } from "./documents/corporateCaseType";
import { corporateQuoteType } from "./documents/corporateQuoteType";
import { artistProjectType, artistShotType } from "./documents/artistProjectType";
import { artistCategoryType } from "./documents/artistCategoryType";
import { artistPageType } from "./documents/artistPageType";

export const schemaTypes: SchemaTypeDefinition[] = [
  // objects
  seoType,
  filmFigureType,
  processStepType,
  localizedItemType,
  localizedParagraphType,
  formStepType,
  artistShotType,
  // documents
  photoType,
  entryPageType,
  corporatePageType,
  corporateCaseType,
  corporateQuoteType,
  artistPageType,
  artistCategoryType,
  artistProjectType,
  siteSettingsType,
  homePageType,
  serviceType,
  mailSettingsType,
  contactMessageType,
];
