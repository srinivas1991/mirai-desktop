/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { Disposable } from '../../../../base/common/lifecycle.js';
import { registerAction2, Action2 } from '../../../../platform/actions/common/actions.js';
import { ServicesAccessor } from '../../../../platform/instantiation/common/instantiation.js';
import { INotificationService } from '../../../../platform/notification/common/notification.js';
import { IProgressService, ProgressLocation } from '../../../../platform/progress/common/progress.js';
import { IQuickInputService } from '../../../../platform/quickinput/common/quickInput.js';
import { ILLMMessageService } from '../../void/common/sendLLMMessageService.js';
import { KeyCode, KeyMod } from '../../../../base/common/keyCodes.js';
import { KeybindingWeight } from '../../../../platform/keybinding/common/keybindingsRegistry.js';
import { IWorkbenchContribution } from '../../../common/contributions.js';
import { Registry } from '../../../../platform/registry/common/platform.js';
import { Extensions as WorkbenchExtensions, IWorkbenchContributionsRegistry } from '../../../common/contributions.js';
import { LifecyclePhase } from '../../../services/lifecycle/common/lifecycle.js';
import { URI } from '../../../../base/common/uri.js';
import { IFileService } from '../../../../platform/files/common/files.js';
import { IWorkspaceContextService } from '../../../../platform/workspace/common/workspace.js';

// Simple AI Native IDE Features
class AIInlineChatAction extends Action2 {
	constructor() {
		super({
			id: 'aiNative.askQuestion',
			title: { value: 'Ask AI about Code', original: 'Ask AI about Code' },
			category: { value: 'AI Native', original: 'AI Native' },
			f1: true,
			keybinding: {
				primary: KeyMod.CtrlCmd | KeyMod.Shift | KeyCode.KeyA,
				weight: KeybindingWeight.WorkbenchContrib
			}
		});
	}

	async run(accessor: ServicesAccessor): Promise<void> {
		const quickInputService = accessor.get(IQuickInputService);
		const llmService = accessor.get(ILLMMessageService);
		const notificationService = accessor.get(INotificationService);

		const question = await quickInputService.input({
			prompt: 'Ask a question about your code...',
			placeHolder: 'e.g., "What does this project do?", "Explain this function", "Find bugs"'
		});

		if (!question) {
			return;
		}

		try {
			let response = '';

			// Get codebase context from indexer
			const indexer = SimpleCodebaseIndexer.getInstance();
			const codebaseContext = indexer ? indexer.getCodebaseContext() : 'No codebase context available.';

			const systemMessage = `You are an AI coding assistant integrated into Mirai IDE. You have access to the user's codebase context below. Use this context to provide helpful, accurate, and actionable responses about their code.

${codebaseContext}

When answering questions about "this project" or "my codebase", refer to the context above. Be specific and reference actual files when relevant.`;

			llmService.sendLLMMessage({
				messagesType: 'chatMessages',
				messages: [
					{
						role: 'system',
						content: systemMessage
					},
					{
						role: 'user',
						content: question
					}
				],
				separateSystemMessage: undefined,
				chatMode: null,
				modelSelection: null,
				modelSelectionOptions: undefined,
				overridesOfModel: undefined,
				onText: ({ fullText }: any) => {
					response = fullText;
				},
				onFinalMessage: ({ fullText }: any) => {
					response = fullText;
					notificationService.info(`AI Response: ${response.substring(0, 100)}...`);
				},
				onError: ({ message }: any) => {
					notificationService.error(`AI Error: ${message}`);
				},
				onAbort: () => {
					notificationService.info('AI request cancelled');
				},
				logging: {
					loggingName: 'AI Inline Chat with Codebase Context',
					loggingExtras: { question: question.substring(0, 50) }
				}
			});

		} catch (error) {
			notificationService.error(`Failed to ask AI: ${error}`);
		}
	}
}

class AIRefactoringAction extends Action2 {
	constructor() {
		super({
			id: 'aiNative.refactorCode',
			title: { value: 'AI Refactoring', original: 'AI Refactoring' },
			category: { value: 'AI Native', original: 'AI Native' },
			f1: true,
			keybinding: {
				primary: KeyMod.CtrlCmd | KeyMod.Shift | KeyCode.KeyR,
				weight: KeybindingWeight.WorkbenchContrib
			}
		});
	}

	async run(accessor: ServicesAccessor): Promise<void> {
		const quickInputService = accessor.get(IQuickInputService);
		const llmService = accessor.get(ILLMMessageService);
		const notificationService = accessor.get(INotificationService);

		const refactoringOptions = [
			'Extract Function',
			'Extract Variable',
			'Add Error Handling',
			'Optimize Performance',
			'Add Documentation',
			'Modernize Code',
			'Generate Tests',
			'Simplify Logic',
			'Security Review'
		];

		const selectedOption = await quickInputService.pick(
			refactoringOptions.map(option => ({ label: option })),
			{ placeHolder: 'Choose a refactoring option...' }
		);

		if (!selectedOption) {
			return;
		}

		try {
			let response = '';

			llmService.sendLLMMessage({
				messagesType: 'chatMessages',
				messages: [
					{
						role: 'system',
						content: `You are an expert code refactoring assistant. Help with: ${selectedOption.label}. Provide clear, actionable suggestions with code examples.`
					},
					{
						role: 'user',
						content: `Please help me with: ${selectedOption.label}`
					}
				],
				separateSystemMessage: undefined,
				chatMode: null,
				modelSelection: null,
				modelSelectionOptions: undefined,
				overridesOfModel: undefined,
				onText: ({ fullText }: any) => {
					response = fullText;
				},
				onFinalMessage: ({ fullText }: any) => {
					response = fullText;
					notificationService.info(`AI Refactoring complete! Check console for details.`);
					console.log('AI Refactoring Response:', response);
				},
				onError: ({ message }: any) => {
					notificationService.error(`Refactoring failed: ${message}`);
				},
				onAbort: () => {
					notificationService.info('Refactoring cancelled');
				},
				logging: {
					loggingName: 'AI Refactoring',
					loggingExtras: { refactoringType: selectedOption.label }
				}
			});

		} catch (error) {
			notificationService.error(`Failed to refactor: ${error}`);
		}
	}
}

class ManualIndexAction extends Action2 {
	constructor() {
		super({
			id: 'aiNative.indexCodebase',
			title: { value: 'Index Codebase for AI', original: 'Index Codebase for AI' },
			category: { value: 'AI Native', original: 'AI Native' },
			f1: true
		});
	}

	async run(accessor: ServicesAccessor): Promise<void> {
		const notificationService = accessor.get(INotificationService);
		const fileService = accessor.get(IFileService);
		const workspaceService = accessor.get(IWorkspaceContextService);

		// Create a temporary indexer instance to run indexing manually
		const indexer = new SimpleCodebaseIndexer(fileService, workspaceService, notificationService);
		await indexer.indexCodebase(); // Now public method
	}
}

class CodebaseAnalysisAction extends Action2 {
	constructor() {
		super({
			id: 'aiNative.analyzeCodebase',
			title: { value: 'Analyze Codebase with AI', original: 'Analyze Codebase with AI' },
			category: { value: 'AI Native', original: 'AI Native' },
			f1: true
		});
	}

	async run(accessor: ServicesAccessor): Promise<void> {
		const quickInputService = accessor.get(IQuickInputService);
		const llmService = accessor.get(ILLMMessageService);
		const notificationService = accessor.get(INotificationService);
		const progressService = accessor.get(IProgressService);

		const query = await quickInputService.input({
			prompt: 'What would you like to analyze about your codebase?',
			placeHolder: 'e.g., "Find all authentication patterns", "Analyze error handling", "Review API design"'
		});

		if (!query) {
			return;
		}

		await progressService.withProgress({
			location: ProgressLocation.Notification,
			title: 'Analyzing Codebase',
			cancellable: true
		}, async (progress) => {
			try {
				progress.report({ message: 'Gathering enhanced codebase context...' });

				// Get enhanced codebase context from indexer
				const indexer = SimpleCodebaseIndexer.getInstance();
				const codebaseContext = indexer ? indexer.getCodebaseContext(12000) : 'No codebase context available. Please run indexing first.';

				progress.report({ message: 'Analyzing with AI...' });

				let response = '';

				llmService.sendLLMMessage({
					messagesType: 'chatMessages',
					messages: [
						{
							role: 'system',
							content: `You are an expert software architect analyzing a codebase. You have access to the user's indexed codebase context below. Use this context to provide comprehensive analysis with actionable insights.

${codebaseContext}

The user's query is: "${query}"

Provide a detailed analysis based on the query and the codebase context above. Be specific and reference actual files when relevant.`
						},
						{
							role: 'user',
							content: query
						}
					],
					separateSystemMessage: undefined,
					chatMode: null,
					modelSelection: null,
					modelSelectionOptions: undefined,
					overridesOfModel: undefined,
					onText: ({ fullText }: any) => {
						response = fullText;
					},
					onFinalMessage: ({ fullText }: any) => {
						response = fullText;
						notificationService.info('✅ Codebase analysis complete! Check console for detailed results.');
						console.log('Codebase Analysis:', response);
					},
					onError: ({ message }: any) => {
						notificationService.error(`Analysis failed: ${message}`);
					},
					onAbort: () => {
						notificationService.info('Analysis cancelled');
					},
					logging: {
						loggingName: 'Codebase Analysis',
						loggingExtras: { query: query.substring(0, 100) }
					}
				});

			} catch (error) {
				notificationService.error(`Analysis failed: ${error}`);
			}
		});
	}
}

// Enhanced codebase indexing service with content storage
class SimpleCodebaseIndexer extends Disposable implements IWorkbenchContribution {
	private static _instance: SimpleCodebaseIndexer | null = null;
	private _indexedFiles: Map<string, { content: string; type: string; lastModified: number }> = new Map();
	private _projectSummary: string = '';

	constructor(
		@IFileService private readonly fileService: IFileService,
		@IWorkspaceContextService private readonly workspaceService: IWorkspaceContextService,
		@INotificationService private readonly notificationService: INotificationService
	) {
		super();
		SimpleCodebaseIndexer._instance = this;

		// Auto-index on startup
		setTimeout(() => {
			this.indexCodebase();
		}, 5000); // Wait 5 seconds after startup
	}

	public static getInstance(): SimpleCodebaseIndexer | null {
		return SimpleCodebaseIndexer._instance;
	}

	public getCodebaseContext(maxTokens: number = 8000): string {
		if (this._indexedFiles.size === 0) {
			return 'No codebase context available. Please run indexing first.';
		}

		const files = Array.from(this._indexedFiles.entries());
		let context = `# Codebase Overview\n\n`;
		context += `**Project**: ${this.workspaceService.getWorkspace().folders[0]?.name || 'Unknown'}\n`;
		context += `**Total Files**: ${files.length}\n`;
		context += `**File Types**: ${[...new Set(files.map(([_, data]) => data.type))].join(', ')}\n\n`;

		if (this._projectSummary) {
			context += `## Project Summary\n${this._projectSummary}\n\n`;
		}

		// Add key files with content (prioritize config, README, main files)
		const keyFiles = files
			.filter(([path, data]) => this.isKeyFile(path))
			.slice(0, 10); // Limit to prevent token overflow

		let currentTokens = context.length;
		context += `## Key Files\n\n`;

		for (const [path, data] of keyFiles) {
			const fileSection = `### ${path}\n\`\`\`${data.type}\n${data.content.substring(0, 1000)}\n\`\`\`\n\n`;
			if (currentTokens + fileSection.length > maxTokens) break;
			context += fileSection;
			currentTokens += fileSection.length;
		}

		return context;
	}

	private isKeyFile(path: string): boolean {
		const filename = path.toLowerCase();
		return filename.includes('readme') ||
			filename.includes('package.json') ||
			filename.includes('tsconfig') ||
			filename.includes('main.') ||
			filename.includes('index.') ||
			filename.includes('app.') ||
			filename.includes('config') ||
			filename.endsWith('.md');
	}

	public async indexCodebase(): Promise<void> {
		try {
			const workspaceFolders = this.workspaceService.getWorkspace().folders;

			if (workspaceFolders.length === 0) {
				return;
			}

			this.notificationService.info('🔍 Starting enhanced codebase indexing...');
			this._indexedFiles.clear();

			let totalFiles = 0;
			const fileTypes = new Set<string>();
			const excludePatterns = [
				'node_modules', '.git', 'dist', 'build', 'out', '.vscode',
				'coverage', '.nyc_output', 'target', 'bin', 'obj', '.next',
				'__pycache__', '.pytest_cache', '.tox', 'venv', 'env'
			];

			for (const folder of workspaceFolders) {
				const folderFiles = await this.indexFolder(folder.uri, excludePatterns);
				totalFiles += folderFiles.count;
				folderFiles.types.forEach(type => fileTypes.add(type));
			}

			// Generate project summary from key files
			await this.generateProjectSummary();

			const typesList = Array.from(fileTypes).sort().join(', ');
			this.notificationService.info(
				`🤖 AI Native IDE ready! Indexed ${totalFiles} files with content (${fileTypes.size} types: ${typesList})`
			);

			console.log('Enhanced codebase indexing complete:', {
				totalFiles,
				indexedWithContent: this._indexedFiles.size,
				fileTypes: Array.from(fileTypes),
				workspaceFolders: workspaceFolders.map(f => f.name),
				projectSummary: this._projectSummary.substring(0, 200) + '...'
			});

		} catch (error) {
			console.warn('Failed to index codebase:', error);
			this.notificationService.warn('⚠️ Codebase indexing encountered issues. Check console for details.');
		}
	}

	private async generateProjectSummary(): Promise<void> {
		const keyFiles = Array.from(this._indexedFiles.entries())
			.filter(([path]) => this.isKeyFile(path))
			.slice(0, 5);

		if (keyFiles.length === 0) {
			this._projectSummary = 'No key files found for project summary.';
			return;
		}

		let summary = 'This appears to be ';
		const packageJson = keyFiles.find(([path]) => path.includes('package.json'));
		const readme = keyFiles.find(([path]) => path.toLowerCase().includes('readme'));

		if (packageJson) {
			try {
				const pkg = JSON.parse(packageJson[1].content);
				summary += `a ${pkg.description || 'JavaScript/TypeScript'} project named "${pkg.name}". `;
				if (pkg.dependencies) {
					const deps = Object.keys(pkg.dependencies).slice(0, 5);
					summary += `Key dependencies: ${deps.join(', ')}. `;
				}
			} catch (e) {
				summary += 'a JavaScript/TypeScript project. ';
			}
		}

		if (readme) {
			const readmeContent = readme[1].content.substring(0, 500);
			summary += `README excerpt: "${readmeContent.replace(/\n/g, ' ')}"`;
		}

		this._projectSummary = summary;
	}

	private async indexFolder(folderUri: URI, excludePatterns: string[]): Promise<{ count: number; types: Set<string> }> {
		const types = new Set<string>();
		let count = 0;

		try {
			const stat = await this.fileService.resolve(folderUri);

			if (!stat.children) {
				return { count, types };
			}

			for (const child of stat.children) {
				// Skip excluded directories
				if (excludePatterns.some(pattern => child.name.includes(pattern))) {
					continue;
				}

				if (child.isDirectory) {
					// Recursively index subdirectories
					const subResult = await this.indexFolder(child.resource, excludePatterns);
					count += subResult.count;
					subResult.types.forEach(type => types.add(type));
				} else {
					// Check if it's a code file
					const extension = child.name.split('.').pop()?.toLowerCase();
					if (extension && this.isCodeFile(extension)) {
						count++;
						types.add(extension);

						// Store content for key files or small files
						const relativePath = this.workspaceService.getWorkspace().folders[0]?.uri.fsPath
							? child.resource.fsPath.replace(this.workspaceService.getWorkspace().folders[0].uri.fsPath, '')
							: child.name;

						if (this.isKeyFile(relativePath) || (child.size && child.size < 50000)) { // Index files under 50KB
							try {
								const content = await this.fileService.readFile(child.resource);
								this._indexedFiles.set(relativePath, {
									content: content.value.toString(),
									type: extension,
									lastModified: child.mtime || 0
								});
							} catch (error) {
								console.warn(`Failed to read file ${child.resource.fsPath}:`, error);
							}
						}
					}
				}
			}
		} catch (error) {
			console.warn(`Failed to index folder ${folderUri.fsPath}:`, error);
		}

		return { count, types };
	}

	private isCodeFile(extension: string): boolean {
		const codeExtensions = new Set([
			// Web technologies
			'ts', 'tsx', 'js', 'jsx', 'vue', 'svelte',
			'html', 'htm', 'css', 'scss', 'sass', 'less',

			// Backend languages
			'py', 'java', 'c', 'cpp', 'cc', 'cxx', 'h', 'hpp',
			'cs', 'go', 'rs', 'php', 'rb', 'kt', 'scala',
			'swift', 'dart', 'lua', 'perl', 'sh', 'bash',

			// Functional languages
			'hs', 'elm', 'clj', 'cljs', 'ml', 'fs', 'fsx',

			// Config and data
			'json', 'yaml', 'yml', 'toml', 'xml', 'ini',
			'env', 'config', 'conf', 'properties',

			// Documentation
			'md', 'mdx', 'rst', 'txt', 'adoc',

			// Build and deployment
			'dockerfile', 'makefile', 'cmake', 'gradle',
			'pom', 'package', 'cargo', 'gemfile', 'podfile'
		]);

		return codeExtensions.has(extension);
	}
}

// Register actions
registerAction2(AIInlineChatAction);
registerAction2(AIRefactoringAction);
registerAction2(ManualIndexAction);
registerAction2(CodebaseAnalysisAction);

// Register the indexer service
Registry.as<IWorkbenchContributionsRegistry>(WorkbenchExtensions.Workbench)
	.registerWorkbenchContribution(SimpleCodebaseIndexer, LifecyclePhase.Eventually);
