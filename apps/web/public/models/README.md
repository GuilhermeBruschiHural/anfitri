# Modelo 3D do apartamento (landing /preview)

Coloque aqui o modelo do apartamento mobiliado como **`apartment.glb`**:

    apps/web/public/models/apartment.glb

Requisitos:
- Formato **glTF binário (.glb)** — de preferência SEM compressão Draco (se for
  Draco, avise que eu ligo o DRACOLoader).
- Interior mobiliado (para o walkthrough fazer sentido).
- Licença que permita uso comercial (Sketchfab/CGTrader/Poly Haven, etc).

Assim que o arquivo estiver aqui, a rota /preview carrega o modelo e a câmera
percorre da entrada até a sala. O trajeto/altura da câmera é afinado nas constantes
PATH_* em apps/web/app/_components/landing/cinematic-stage.tsx (faço com seus prints).
