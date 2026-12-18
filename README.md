# Whiteboard Studio (Browser / C#)

A responsive browser-based whiteboard built with **C# and Blazor WebAssembly on .NET 10**. The drawing surface uses the browser's HTML Canvas API through a small JavaScript module, while the application UI, toolbar, settings and interactions are written in C# / Razor.

## Features

- Pen, marker, highlighter and pixel eraser
- Ten preset colours plus a custom colour picker
- Adjustable brush size from 1 to 40 px
- Undo and redo (Ctrl+Z, Ctrl+Y or Ctrl+Shift+Z)
- Clear board
- Export drawing as a PNG image (Ctrl+S)
- Mouse, trackpad, touch and stylus input
- Responsive layout for desktop, tablet and mobile browsers
- High-DPI canvas rendering

## Requirements

- **.NET 10 SDK** (the SDK includes the .NET 10 runtime)
- Visual Studio Community 2026 with the **ASP.NET and web development** workload, if using Visual Studio
- A modern browser (Chrome, Edge, Firefox or Safari)

Get the current .NET 10 SDK from https://dotnet.microsoft.com/download/dotnet/10.0.

## Run locally with the command line

1. Extract the project ZIP.
2. Open a terminal in the `WhiteboardWeb` folder.
3. Restore and run the app:

   ```bash
   dotnet restore
   dotnet run
   ```

4. Open the local URL printed in the terminal (usually `http://localhost:5xxx` or `https://localhost:7xxx`).

## Run with Visual Studio

1. Install Visual Studio Community 2026.
2. In the Visual Studio Installer, select the **ASP.NET and web development** workload. Make sure the .NET 10 SDK component is installed.
3. Open `WhiteboardWeb.csproj` in Visual Studio and press **F5**.

You can install or remove workloads later: open **Visual Studio Installer** from the Start menu, find your Visual Studio installation, select **Modify**, then select the workloads or individual components you need and apply the changes. You do not need to install every workload now.

## Publish for a website

Publish the static WebAssembly app:

```bash
   dotnet publish -c Release -o publish
```

Deploy the contents of the generated `publish/wwwroot` folder to any static web host that serves files over HTTP(S), such as GitHub Pages, Azure Static Web Apps, Netlify or a standard web server. Configure the host to serve `index.html` as the fallback for the site route. If deploying under a subpath (rather than the domain root), update the `<base href="/" />` value in `wwwroot/index.html` to match that subpath before publishing.

## Project structure

- `Whiteboard.razor` — C# UI, tool state and JS interop calls
- `wwwroot/js/whiteboard.js` — pointer input and canvas drawing
- `wwwroot/css/app.css` — responsive visual styling
- `Program.cs` — Blazor WebAssembly startup
- `wwwroot/index.html` — browser entry point

The canvas and drawing history currently live in the browser session. Export to PNG to keep a copy of a board; server-side accounts and cloud saving are not included.
