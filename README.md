# Agent Electronizer

A simple command-line tool to package a web application (a folder with an HTML file) into a distributable Electron application for Windows.

## Description

This tool automates the process of creating an Electron application from a simple HTML-based project. It performs the following steps:

1.  Scans a specified folder for an HTML file (preferring `index.html`).
2.  Creates a new output directory for the Electron project.
3.  Generates the necessary `package.json`, `main.js`, and `preload.js` files.
4.  Copies a provided icon file.
5.  Installs dependencies using `npm install`.
6.  Builds a distributable Windows installer using `electron-builder`.

## Usage

```bash
agent-electronize.exe <folder> [options]
```

### Arguments

-   `<folder>`: The path to the folder containing your web application (e.g., with an `index.html` file).

### Options

-   `--out <dir>`: The output directory where the Electron project will be created. Defaults to a new directory inside `<folder>` named `<your-app-name>-electron`.
-   `--name <productName>`: The name of your application. Defaults to the name of the HTML file.
-   `--icon <path-to-ico>`: The path to an `.ico` file to use as the application icon.

## Example

```bash
agent-electronize.exe C:\path\to\my-web-app --name "My Awesome App" --icon C:\path\to\my-icon.ico
```

This will create a new directory `C:\path\to\my-web-app\my-awesome-app-electron`, build the Electron app, and generate an installer in the `dist` sub-directory.

