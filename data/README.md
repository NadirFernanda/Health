# Municípios de Angola

`municipios-angola.csv` contém 326 municípios distribuídos pelas 21 províncias da [Lei n.º 14/24](https://mat.gov.ao/media/uploads/Lei_14_24_de_5_de_Setembro_DPA_a22c72891b.pdf). A transcrição foi obtida do [repositório AGL-_DPA2025_SM](https://github.com/sam190890/AGL-_DPA2025_SM/blob/main/Angola_DPA_Municipios.csv), que declara uso de OCR e IA e recomenda conferência dos nomes. A atribuição sugerida pelo autor é CC BY 4.0.

`python scripts/generate-municipios.py` regenera o módulo TypeScript após corrigir ou atualizar o CSV. O gerador verifica os totais de 21 províncias e 326 municípios e recusa entradas duplicadas.
