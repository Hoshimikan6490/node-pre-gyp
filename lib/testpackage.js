module.exports = exports = testpackage;

exports.usage = 'Tests that the staged package is valid';

const fs = require('fs');
const path = require('path');
const log = require('./util/log.js');
const existsAsync = fs.exists || path.exists;
const versioning = require('./util/versioning.js');
const napi = require('./util/napi.js');
const testbinary = require('./testbinary.js');
const tar = require('tar');
const { ensureDir } = require('./util/fs.js');

function testpackage(gyp, argv, callback) {
	const { package_json } = gyp;
	const napi_build_version = napi.get_napi_build_version_from_command_args(argv);
	const opts = versioning.evaluate(package_json, gyp.opts, napi_build_version);
	const tarball = opts.staged_tarball;
	existsAsync(tarball, (found) => {
		if (!found) {
			return callback(new Error(`Cannot test package because ${tarball} missing: run \`node-pre-gyp package\` first`));
		}
		const to = opts.module_path;
		function on_entry(entry) {
			log.info('install', `unpacking [${entry.path}]`);
		}

		ensureDir(to)
			.then(() =>
				tar.extract({
					file: tarball,
					cwd: to,
					strip: 1,
					onentry: on_entry,
				}),
			)
			.then(
				() => {
					testbinary(gyp, argv, (err) => {
						if (err) {
							return callback(err);
						}
						console.log(`[${package_json.name}] Package appears valid`);
						return callback();
					});
				},
				(err) => callback(err),
			);
	});
}
