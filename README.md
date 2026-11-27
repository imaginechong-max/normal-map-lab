# Normal Map Direction & Boundary Lab

Eight executable tests for normal-map direction and periodic boundary sampling. Three generated inputs, nine actual PNG outputs, and SHA-256 records let you inspect the pixels behind the assertions.

- **Direction:** this generator's DirectX output complements the green channel; red, blue and alpha stay unchanged.
- **Boundaries:** compare clamp and wrap against an explicitly padded periodic reference, including smoothing.
- **Verification:** decode the supplied PNGs, check dimensions and chunk CRCs, and compare file and raw RGBA hashes.

[Try your image in AwesomeTexture Normal Map Generator](https://awesometexture.com/normal-map-generator/)

## Run independently

Requires Node.js **22 or later** and npm. No third-party packages, API keys, browser, parent project or image downloads are needed. From this standalone directory:

```sh
npm ci --offline --ignore-scripts --no-audit --no-fund
npm test
npm run verify
npm run generate
npm run verify
```

Expected: **8 tests pass**, **12 PNGs verify**, generation reports **12 files / 0 external dependencies**, then regenerated PNGs verify again. Verify before generation to check committed examples before overwriting them. The empty dependency lock requires no package downloads. `.gitattributes` disables line-ending conversion so a clone preserves the audited Worker and JSON bytes, including on Windows.

`npm run check` tests and verifies existing examples without overwriting them. Generation writes only `fixtures/`, `outputs/` and `RESULTS.json`. Keep committed results for comparison: file hashes are pinned to the reviewed runtime; PNG compression bytes can differ between Node/zlib releases even when pixels match. Compare `rgbaSha256` separately; report any difference rather than silently accepting it. Tested environment: **Windows, Node 24.15.0 / npm 11.12.1**. Node 22+ is the intended minimum, not a tested cross-platform matrix.

## What the eight tests establish

| Test | Measured assertion |
| --- | --- |
| Flat input | Every pixel is `[128, 128, 255, 255]` with default OpenGL settings. |
| Horizontal ramp | An interior pixel is `[95, 128, 251, 255]` at strength 4 / blur 0. |
| Vertical ramp | An interior pixel is `[128, 160, 251, 255]` in OpenGL and `[128, 95, 251, 255]` in DirectX. |
| Direction change | At every pixel DirectX green is `255 - OpenGL green`; other channels match. |
| Wrap, blur 0 | Output equals the cropped result of a periodically padded input; clamp differs. |
| Wrap, blur 1 | Padded-reference error is at most one encoded channel level, allowing floating-point accumulation order. |
| Parameters | Strength and smoothing cause pixel changes on an authored step input. |
| Alpha/validation | Alpha is retained and invalid strength is rejected. |

For the same-direction image-generation workflow, read the [OpenGL vs DirectX green-channel test](https://awesometexture.com/guides/opengl-vs-directx-normal-map/). To flip an **existing** normal PNG rather than regenerate it, use the separate [Channel Packer & Normal Flipper](https://awesometexture.com/channel-packer/). These online tools are optional; the lab tests above remain fully offline.

Read [the assertions](test/normal.test.mjs) for exact conditions. Defaults: strength **4**, blur radius **1**, OpenGL, Tileable Sampling **off**. Generated examples use those defaults plus OpenGL/wrap and DirectX/wrap for each input. In the browser, blur is called Smoothing. [RESULTS.json](RESULTS.json) records parameters, dimensions, input links and file/RGBA hashes for every output.

## Inspect actual PNGs

The **64 x 48** periodic grayscale fixture is:

`round(128 + 40 sin(2*pi*x/64) + 30 sin(2*pi*y/48))`

The ramps are **32 x 24**. These are authored scalar inputs, not photographs or measured heights.

| Periodic input | OpenGL / wrap | DirectX / wrap |
| --- | --- | --- |
| ![Authored input](fixtures/periodic.png) | ![Actual OpenGL output](outputs/periodic-gl-wrap.png) | ![Actual DirectX output](outputs/periodic-dx-wrap.png) |

Compare [OpenGL/clamp](outputs/periodic-gl-clamp.png) with [OpenGL/wrap](outputs/periodic-gl-wrap.png). Wrap samples the opposite side during both smoothing and differentiation. It does **not** force opposite RGB columns to be identical: adjacent samples of a periodic field can have different normals. The padded-reference test isolates that sampling behavior.

`verify.mjs` checks this package's own RGBA8, filter-0 PNGs, not arbitrary user images. It validates CRCs, rejects unexpected metadata, inflates pixels and checks RGBA hashes. The Worker runs synchronously in a Node VM harness; this is not a browser Worker scheduling, GPU, performance or 3D shading benchmark.

## Mathematics and limits

The kernel estimates a height proxy from weighted RGB brightness, optionally applies an alpha-weighted separable box blur, takes centered finite differences, and encodes the normalized vector `(-strength*dx, strength*dy, 1)`. Image Y increases downward. DirectX complements the encoded green byte: flat OpenGL green 128 becomes DirectX 127 due to byte quantization.

This describes **this generator**, not every application's convention. Photo color and illumination are not known geometry. Tileable Sampling cannot repair arbitrary source discontinuities, UV seams, mesh normals or material settings. These tests do not establish physical accuracy, superiority over competitors, or Blender/Unreal compatibility. No 3D render comparison is included.

Related measured explanations: [green-channel experiment](https://awesometexture.com/guides/opengl-vs-directx-normal-map/) and [boundary-sampling limits](https://awesometexture.com/guides/normal-map-tileable-sampling-seams/).

## Apply the boundary findings

The [Tileable Sampling guide](https://awesometexture.com/guides/normal-map-tileable-sampling-seams/) explains when periodic sampling helps and why it does not repair mismatched source images, UVs, or model normals. To test your own image, open the [Normal Map Generator](https://awesometexture.com/normal-map-generator/); the [AwesomeTexture workspace](https://awesometexture.com/) also links the independent texture tools and paired workflow. The lab reports pixel assertions, not physical reconstruction accuracy or renderer compatibility.

## Provenance and license

The Worker is a byte-identical copy of AwesomeTexture's own kernel, pinned in [KERNEL-PROVENANCE.json](KERNEL-PROVENANCE.json). Harness, tests, PNG writer/verifier and synthetic fixtures were authored for this package. No competitor source, external photos, fonts, shaders or HDR are included. See [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

Released under the [MIT License](LICENSE). Copyright (c) 2026 AwesomeTexture. The grant covers this repository's original code, documentation, synthetic fixtures and generated outputs. No third-party packages or photographs are bundled. `private: true` prevents accidental npm publishing; this repository is distributed through GitHub, not npm. No deployment or CI is configured.

[PUBLIC-FILES.json](PUBLIC-FILES.json) records the 29-file scope and hashes every other file; its own hash is deliberately excluded to avoid circular hashing. Reproduction needs no Cloudflare, GSC, analytics, credentials or production configuration.
