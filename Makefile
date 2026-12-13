.PHONY: help install dev-store dev-admin dev-control typecheck build mobile-assets mobile-sync mobile-android mobile-ios mobile-add-android mobile-add-ios mobile-build-android mobile-build-ios

NPM ?= npm

help:
	@echo "Chopi commands:"
	@echo "  make install          Install all workspace dependencies"
	@echo "  make dev-store        Run the buyer marketplace on port 3000"
	@echo "  make dev-admin        Run the seller workspace on port 3001"
	@echo "  make dev-control      Run Chopi shop operations on port 3002"
	@echo "  make typecheck        Typecheck all web apps"
	@echo "  make build            Build all web apps"
	@echo "  make mobile-sync      Sync Capacitor projects"
	@echo "  make mobile-assets    Generate Chopi icons and splash assets"
	@echo "  make mobile-android   Open the Android project"
	@echo "  make mobile-ios       Open the iOS project"
	@echo "  make mobile-add-android   Generate the Android platform project once"
	@echo "  make mobile-add-ios       Generate the iOS platform project once"
	@echo "  make mobile-build-android Build the Android app"
	@echo "  make mobile-build-ios     Build the iOS app (macOS only)"

install:
	$(NPM) install

mobile-assets:
	$(NPM) run mobile:assets

dev-store:
	$(NPM) run dev:store

dev-admin:
	$(NPM) run dev:admin

dev-control:
	$(NPM) run dev:control

typecheck:
	$(NPM) run typecheck

build:
	$(NPM) run build

mobile-sync:
	$(NPM) run mobile:sync

mobile-android:
	$(NPM) run mobile:android

mobile-ios:
	$(NPM) run mobile:ios

mobile-add-android:
	$(NPM) run cap:add:android --workspace @chopi/store-mobile

mobile-add-ios:
	$(NPM) run cap:add:ios --workspace @chopi/store-mobile

mobile-build-android:
	$(NPM) run mobile:build:android

mobile-build-ios:
	$(NPM) run mobile:build:ios
