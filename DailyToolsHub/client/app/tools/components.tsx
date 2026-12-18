import type { ComponentType } from "react";
import { DocumentConverter } from "./document-converter";
import { VideoToAudio } from "./video-to-audio";
import { CompressPdf, MergePdf, SplitPdf } from "./pdf-tools";
import { VideoDownload } from "./video-download";
import { DecimoTerceiro, Ferias, Rescisao, SalarioLiquido } from "./clt-tools";
import { DiasUteis } from "./dias-uteis";
import { FipeLookup } from "./fipe";
import { PixQrCode } from "./pix";
import { ImageCompressor, ImageConverter, ImageResizer } from "./image-tools";
import { VideoCompressor, VideoConverter, VideoToGif } from "./video-tools";
import {
  BarcodeGenerator,
  CepConsult,
  CnpjConsult,
  CnpjValidator,
  CpfValidator,
  CurrencyConverter,
  FakerGenerator,
  GeoIpConsult,
  HolidaysConsult,
  NumberToText,
  QrCodeGenerator,
} from "./utility-tools";

/** Liga cada slug do catálogo (registry.ts) ao componente que implementa a ferramenta. */
export const TOOL_COMPONENTS: Record<string, ComponentType> = {
  "juntar-pdf": MergePdf,
  "dividir-pdf": SplitPdf,
  "comprimir-pdf": CompressPdf,
  "pdf-para-word": () => <DocumentConverter only="pdf-to-docx" />,
  "word-para-pdf": () => <DocumentConverter only="docx-to-pdf" />,
  "txt-para-pdf": () => <DocumentConverter only="txt-to-pdf" />,
  "imagens-para-pdf": () => <DocumentConverter only="images-to-pdf" />,
  "converter-imagem": ImageConverter,
  "heic-para-jpg": () => <ImageConverter heicPage />,
  "comprimir-imagem": ImageCompressor,
  "redimensionar-imagem": ImageResizer,
  "converter-video": VideoConverter,
  "comprimir-video": VideoCompressor,
  "video-para-gif": VideoToGif,
  "extrair-audio-de-video": VideoToAudio,
  "baixar-video": VideoDownload,
  "calculadora-salario-liquido": SalarioLiquido,
  "calculadora-rescisao": Rescisao,
  "calculadora-ferias": Ferias,
  "calculadora-decimo-terceiro": DecimoTerceiro,
  "calculadora-dias-uteis": DiasUteis,
  "consulta-cnpj": CnpjConsult,
  "consulta-cep": CepConsult,
  "consulta-ip": GeoIpConsult,
  "tabela-fipe": FipeLookup,
  "feriados-nacionais": HolidaysConsult,
  "validar-cpf": CpfValidator,
  "validar-cnpj": CnpjValidator,
  "gerador-de-pessoas": FakerGenerator,
  "gerador-qr-code": QrCodeGenerator,
  "gerador-codigo-de-barras": BarcodeGenerator,
  "gerador-pix-qr-code": PixQrCode,
  "conversor-de-moedas": CurrencyConverter,
  "numero-por-extenso": NumberToText,
};
